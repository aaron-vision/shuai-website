import fs from 'node:fs';
import path from 'node:path';
import {
  ALLOWED_FIELDS,
  BILINGUAL_GROUPS,
  FEATURED_LIMIT,
  PAPER_FIELDS,
  PRIMARY_ROLES,
  ROLE_EN,
  REQUIRED_FIELDS,
} from './rules.mjs';
import { createContentStore } from '../../src/lib/content.js';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DOI_RE = /^https:\/\/doi\.org\/10\.\d{4,9}\/\S+$/;
const HEADLINE_RE = /^(?:[^<>]|<br>|<span class="blue">|<\/span>|<i>|<\/i>)*$/;

const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const isInteger = (value) => Number.isInteger(Number(value));

function checkBilingualPairs(entry, errors) {
  for (const [name, [zhKey, enKey]] of Object.entries(BILINGUAL_GROUPS)) {
    const hasZh = Object.hasOwn(entry.data, zhKey);
    const hasEn = Object.hasOwn(entry.data, enKey);
    if (!hasZh && !hasEn) continue;
    const fields = REQUIRED_FIELDS[entry.data.type] || [];
    if (fields.includes(zhKey) || fields.includes(enKey)) {
      if (!hasZh || !hasEn) {
        errors.push(`${entry.file}: 必须同时提供 ${zhKey} 与 ${enKey}`);
        continue;
      }
      const zhValue = entry.data[zhKey];
      const enValue = entry.data[enKey];
      if (Array.isArray(zhValue) || Array.isArray(enValue)) {
        if (!Array.isArray(zhValue) || !Array.isArray(enValue)) errors.push(`${entry.file}: ${name} 的中英文格式不一致`);
      } else if (typeof zhValue !== typeof enValue) {
        errors.push(`${entry.file}: ${name} 的中英文类型不一致`);
      }
    }
  }
}

export function statsFromStore(store) {
  const entries = store.entries;
  const papers = store.getAllPapers();
  const essays = store.getAllEssays();
  const projects = store.getProjects();
  const research = store.getResearchPage();
  const publications = store.getPublicationsPage();
  const about = store.getAboutPage();
  const countTypes = {};
  for (const entry of entries) countTypes[entry.data.type] = (countTypes[entry.data.type] || 0) + 1;
  return {
    counts: {
      files: entries.length,
      researchTopics: research.topics.length,
      publicationGroups: publications.groups.length,
      papers: papers.length,
      primaryPapers: publications.groups.reduce((n, g) => n + g.primary.length, 0),
      coauthorPapers: publications.groups.reduce((n, g) => n + g.coauthor.length, 0),
      featuredPapers: store.getFeaturedPapers().length,
      projects: projects.length,
      piProjects: publications.projects.pi.length,
      participantProjects: publications.projects.participant.length,
      essays: essays.length,
      translatedEssays: essays.filter((essay) => essay.hasEn).length,
      works: about.works.length,
      education: about.education.length,
    },
    paperIds: papers.map((paper) => paper.id).sort(),
    essaySlugs: essays.map((essay) => essay.slug).sort(),
  };
}

export function compareStats(actual, baseline) {
  if (!baseline) return { reductions: [], additions: [], changed: true };
  const reductions = [];
  const additions = [];
  for (const [key, before] of Object.entries(baseline.counts || {})) {
    const after = actual.counts[key] ?? 0;
    if (after < before) reductions.push(`${key}: ${before} → ${after}`);
    if (after > before) additions.push(`${key}: ${before} → ${after}`);
  }
  const previousPapers = new Set(baseline.paperIds || []);
  const currentPapers = new Set(actual.paperIds || []);
  for (const id of previousPapers) if (!currentPapers.has(id)) reductions.push(`论文 id 消失：${id}`);
  const previousEssays = new Set(baseline.essaySlugs || []);
  const currentEssays = new Set(actual.essaySlugs || []);
  for (const slug of previousEssays) if (!currentEssays.has(slug)) reductions.push(`随笔 slug 消失：${slug}`);
  const changed = JSON.stringify(actual) !== JSON.stringify(baseline) || reductions.length > 0;
  return { reductions: [...new Set(reductions)], additions: [...new Set(additions)], changed };
}

function validateEntryFields(entry, errors) {
  const allowed = ALLOWED_FIELDS[entry.data.type];
  for (const key of Object.keys(entry.data)) {
    if (!allowed.has(key)) errors.push(`${entry.file}: 不允许的字段 "${key}"`);
  }
  for (const key of REQUIRED_FIELDS[entry.data.type] || []) {
    if (!Object.hasOwn(entry.data, key)) {
      errors.push(`${entry.file}: 缺少必填字段 "${key}"`);
      continue;
    }
    const value = entry.data[key];
    const optionalText = /description_(zh|en)$/.test(key) && typeof value === 'string';
    const isBoolean = typeof value === 'boolean';
    const isNumber = typeof value === 'number' && Number.isFinite(value);
    if (Array.isArray(value)) {
      if (value.length === 0) errors.push(`${entry.file}: "${key}" 不能为空`);
    } else if (!optionalText && !isBoolean && !isNumber && !isText(value)) {
      errors.push(`${entry.file}: "${key}" 不能为空`);
    }
  }
  checkBilingualPairs(entry, errors);
}

export function validateStore(store, { root = process.cwd(), baseline = null } = {}) {
  const errors = [];
  const warnings = [];
  const entries = store.entries;

  for (const entry of entries) {
    const { file, data } = entry;
    validateEntryFields(entry, errors);

    for (const headlineKey of ['headline_zh', 'headline_en']) {
      if (typeof data[headlineKey] === 'string' && !HEADLINE_RE.test(data[headlineKey])) {
        errors.push(`${file}: ${headlineKey} 只允许 <br>、蓝色高亮 span 与 <i> 标签`);
      }
    }

    const values = JSON.stringify(data);
    if (/(?:javascript:|data:text\/html|<script|<iframe|\son\w+\s*=)/i.test(values)) {
      errors.push(`${file}: 发现不允许的脚本或危险链接`);
    }

    if (['research-topic', 'publication-group', 'project', 'work', 'education'].includes(data.type)) {
      if (!isInteger(data.order)) errors.push(`${file}: order 必须是整数`);
    }
    if (data.type === 'research-topic') {
      if (!SLUG_RE.test(String(data.slug))) errors.push(`${file}: slug 只能使用小写字母、数字和连字符`);
      if (!Array.isArray(data.paper_ids) || data.paper_ids.length === 0) errors.push(`${file}: paper_ids 至少需要一篇论文`);
      else {
        if (new Set(data.paper_ids).size !== data.paper_ids.length) errors.push(`${file}: paper_ids 存在重复`);
        for (const paper of data.papers || []) {
          if (!paper.doi || !/^\d{4}$/.test(paper.year)) errors.push(`${file}: 引用论文 ${paper.id} 缺少合法年份或 DOI`);
        }
      }
      if (data.essay_slugs && (!Array.isArray(data.essay_slugs) || data.essay_slugs.some((s) => !SLUG_RE.test(String(s))))) {
        errors.push(`${file}: essay_slugs 格式错误`);
      }
    }
    if (data.type === 'publication-group') {
      if (!SLUG_RE.test(String(data.slug))) errors.push(`${file}: slug 只能使用小写字母、数字和连字符`);
      if (!Array.isArray(data.papers) || data.papers.length === 0) errors.push(`${file}: papers 至少需要一条论文记录`);
      for (const paper of Array.isArray(data.papers) ? data.papers : []) {
        for (const key of Object.keys(paper || {})) {
          if (!PAPER_FIELDS.includes(key)) errors.push(`${file}: 论文记录含不允许的字段 "${key}"`);
        }
        if (!SLUG_RE.test(String(paper.id || ''))) errors.push(`${file}: 论文 id 缺少或格式错误`);
        if (!/^\d{4}$/.test(String(paper.year ?? '')) || Number(paper.year) < 1900 || Number(paper.year) > 2100) {
          errors.push(`${file}: 论文 ${paper.id || '?'} 年份格式错误`);
        }
        if (!Object.hasOwn(ROLE_EN, paper.role)) errors.push(`${file}: 论文 ${paper.id || '?'} 作者角色不合法`);
        for (const key of ['authors', 'title', 'journal', 'volume', 'pages', 'doi']) {
          if (!isText(paper[key])) errors.push(`${file}: 论文 ${paper.id || '?'} 缺少 ${key === 'doi' ? 'DOI' : key}`);
        }
        if (isText(paper.doi) && !DOI_RE.test(paper.doi)) errors.push(`${file}: 论文 ${paper.id || '?'} DOI 格式应为 https://doi.org/...`);
        if (isText(paper.authors) && !paper.authors.includes('Chang, S.')) {
          errors.push(`${file}: 论文 ${paper.id || '?'} 作者串缺少 Chang, S.`);
        }
        if (typeof paper.featured_home !== 'boolean') errors.push(`${file}: 论文 ${paper.id || '?'} featured_home 必须是布尔值`);
        if (paper.featured_home && !Number.isInteger(Number(paper.featured_order))) {
          errors.push(`${file}: 首页论文 ${paper.id || '?'} 需要整数 featured_order`);
        }
      }
    }
    if (data.type === 'project' && !['pi', 'participant'].includes(data.role)) errors.push(`${file}: role 必须为 pi 或 participant`);
    if (data.type === 'essay') {
      if (!SLUG_RE.test(String(data.slug))) errors.push(`${file}: slug 只能使用小写字母、数字和连字符`);
      if (!['zh', 'en'].includes(data.lang)) errors.push(`${file}: lang 只能是 zh 或 en`);
      if (!isInteger(data.order)) errors.push(`${file}: order 必须是整数`);
      if (typeof data.featured_home !== 'boolean') errors.push(`${file}: featured_home 必须是布尔值`);
      if (data.link_url && !/^https?:\/\/\S+$/.test(data.link_url)) errors.push(`${file}: link_url 必须是 http(s) 链接`);
      if (data.paper_ids) {
        const known = new Set(store.getAllPapers().map((paper) => paper.id));
        if (!Array.isArray(data.paper_ids)) errors.push(`${file}: paper_ids 必须为列表`);
        else for (const id of data.paper_ids) if (!known.has(id)) errors.push(`${file}: paper_ids 引用未知论文 ${id}`);
      }
    }
    if (data.type === 'about') {
      for (const key of ['honors_zh', 'honors_en']) {
        if (!Array.isArray(data[key]) || data[key].length === 0) errors.push(`${file}: ${key} 至少需要一项`);
      }
      if (Array.isArray(data.honors_zh) && Array.isArray(data.honors_en) && data.honors_zh.length !== data.honors_en.length) {
        errors.push(`${file}: 中英文荣誉数量必须一致`);
      }
      if (!/^assets\/images\/portraits\/[a-zA-Z0-9._-]+$/.test(String(data.portrait || ''))) {
        errors.push(`${file}: portrait 必须是 assets/images/portraits/ 中的文件名`);
      } else {
        const publicPath = path.join(root, 'public', data.portrait);
        if (!fs.existsSync(publicPath)) errors.push(`${file}: 找不到公开头像 public/${data.portrait}`);
      }
    }
  }

  const unique = (label, values, fileMap = null) => {
    const seen = new Map();
    for (const value of values) {
      if (seen.has(value)) errors.push(`${fileMap?.get(value) || label}: 重复的 ${label} "${value}"`);
      else seen.set(value, true);
    }
  };
  unique('research-topic slug', entries.filter((e) => e.data.type === 'research-topic').map((e) => e.data.slug));
  unique('publication-group slug', entries.filter((e) => e.data.type === 'publication-group').map((e) => e.data.slug));

  const paperIds = new Map();
  const paperDois = new Map();
  for (const group of store.getPublicationsPage().groups) {
    for (const paper of [...group.primary, ...group.coauthor]) {
      if (paperIds.has(paper.id)) errors.push(`论文 id 重复：${paper.id}`);
      paperIds.set(paper.id, paper.id);
      if (paper.doi) {
        const doiKey = paper.doi.replace(/^https:\/\/doi\.org\//i, '').replace(/\/$/, '').toLowerCase();
        if (paperDois.has(doiKey)) errors.push(`论文 DOI 重复：${paper.doi}`);
        paperDois.set(doiKey, paper.id);
      }
    }
  }

  const featured = store.getFeaturedPapers();
  if (featured.length === 0) errors.push('首页至少需要一篇 featured_home: true 的代表论文');
  if (featured.length > FEATURED_LIMIT) errors.push(`首页代表论文最多 ${FEATURED_LIMIT} 篇，当前 ${featured.length}`);
  const featuredOrders = featured.map((paper) => paper.featuredOrder).filter(Number.isFinite);
  unique('featured_order', featuredOrders);

  for (const type of ['project', 'work', 'education']) {
    const orders = entries.filter((e) => e.data.type === type).map((e) => Number(e.data.order));
    unique(`${type} order`, orders);
  }
  for (const [label, list] of [['项目', store.getProjects()], ['工作经历', store.getAboutPage().works], ['教育经历', store.getAboutPage().education]]) {
    if (list.length === 0) errors.push(`${label} 不能为空`);
  }
  if (store.getResearchPage().topics.length === 0) errors.push('研究方向不能为空');
  if (store.getPublicationsPage().groups.length === 0) errors.push('论文分组不能为空');
  if (store.getAllEssays().length === 0) errors.push('至少需要一篇已公开随笔');

  const stats = statsFromStore(store);
  if (baseline) {
    const diff = compareStats(stats, baseline);
    if (diff.changed) errors.push('content-baseline.json 与当前公开内容不一致，请通过同步脚本更新并核对变更');
  }
  return { errors: [...new Set(errors)], warnings, stats };
}

export function validateContentFiles({ dir, files = null, root = process.cwd(), baseline = null } = {}) {
  let store;
  try {
    store = createContentStore({ dir, files });
  } catch (error) {
    return { errors: [error.message], warnings: [], stats: null, store: null };
  }
  const result = validateStore(store, { root, baseline });
  return { ...result, store };
}

export function summarizeStats(stats) {
  if (!stats) return '无统计';
  const c = stats.counts;
  return `研究方向 ${c.researchTopics}，论文 ${c.papers}（主要作者 ${c.primaryPapers}、其他合作 ${c.coauthorPapers}，首页 ${c.featuredPapers}），项目 ${c.projects}（主持 ${c.piProjects}、参与 ${c.participantProjects}），随笔 ${c.essays}（双语 ${c.translatedEssays}），工作经历 ${c.works}，教育经历 ${c.education}`;
}

export function paperSection(paper) {
  return PRIMARY_ROLES.has(paper.roleZh) ? 'primary' : 'coauthor';
}
