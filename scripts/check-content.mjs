import './sync-content.mjs';
import {
  getHome,
  getResearchPage,
  getPublicationsPage,
  getFeaturedPapers,
  getWritingPage,
  getAboutPage,
} from '../src/lib/content.js';

const home = getHome();
const research = getResearchPage();
const publications = getPublicationsPage();
const featured = getFeaturedPapers();
const writing = getWritingPage();
const about = getAboutPage();

const errors = [];
const expect = (condition, message) => { if (!condition) errors.push(message); };

expect(home.headline_zh && home.headline_en, '首页缺少中英文标题');
expect(research.topics.length === 3, `研究方向应为 3 个，当前 ${research.topics.length}`);
expect(research.projects.length === 3, `代表性主持项目应为 3 个，当前 ${research.projects.length}`);
expect(publications.groups.length === 5, `论文分组应为 5 组，当前 ${publications.groups.length}`);
const paperCount = publications.groups.reduce((n, g) => n + g.primary.length + g.coauthor.length, 0);
expect(paperCount === 21, `论文总数应为 21 篇，当前 ${paperCount}`);
expect(publications.projects.pi.length === 3 && publications.projects.participant.length === 2, '科研项目应为主持 3 项、参与 2 项');
expect(featured.length === 3, `首页代表论文应为 3 篇，当前 ${featured.length}`);
expect(writing.essays.length >= 1, '至少需要 1 篇随笔');
expect(about.works.length === 3, `工作经历应为 3 条，当前 ${about.works.length}`);
expect(about.education.length === 3, `教育经历应为 3 条，当前 ${about.education.length}`);

if (errors.length) {
  console.error('内容检查未通过：');
  for (const message of errors) console.error('  ✗', message);
  process.exit(1);
}
console.log(`内容检查通过：研究方向 ${research.topics.length}，论文 ${paperCount}（首页 ${featured.length}），项目 ${publications.projects.pi.length + publications.projects.participant.length}，随笔 ${writing.essays.length}，工作经历 ${about.works.length}，教育经历 ${about.education.length}`);
