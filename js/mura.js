// むら(いまは かりの 章えらび)。かじや・へんせい・ずかん・きろく は つぎに ここへ足す。
//   足すとき: index.html の #mura に入れ物を足し、Save.data.forge / party / zukan / stats を読む・書く。
import { CHAPTERS, CHAPTER_NAMES } from './chapters/index.js';
import { CONFIG } from './config.js';
import { Save } from './save.js';
import { Sfx } from './sfx.js';
import { hashFlag } from './util.js';

const $ = (id) => document.getElementById(id);
const unlockAll = hashFlag('unlock');

export const Mura = {
  onChapter: null, onBack: null,     // main.js が入れる
  init() {
    $('mBack').addEventListener('click', () => this.onBack && this.onBack());
  },
  // 章 n を 今 えらべるか
  canPlay(n) { return !!CHAPTERS[n] && (unlockAll || n <= Save.data.cleared + 1); },
  render() {
    const d = Save.data;
    const dr = $('diffRow'); dr.innerHTML = '';
    CONFIG.DIFF.forEach((df, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'sbtn' + (d.diff === i ? ' on' : ''); b.textContent = df.name;
      b.addEventListener('click', () => { d.diff = i; Save.save(); Sfx.play('cursor'); this.render(); });
      dr.appendChild(b);
    });
    const list = $('chList'); list.innerHTML = '';
    for (let n = 1; n <= 10; n++) {
      const ok = this.canPlay(n), made = !!CHAPTERS[n], md = d.medals[n] || {};
      const stars = (md.clear ? '●' : '') + (md.nodown ? '●' : '') + (md.hard ? '●' : '');
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chbtn' + (ok ? '' : ' lock');
      b.innerHTML = n + '. ' + CHAPTER_NAMES[n] + '<small>' + (ok ? (stars ? '<span class="md">' + stars + '</span>' : 'まだ クリアしていない') : made ? 'まえの しょうを クリアしよう' : 'じゅんびちゅう') + '</small>';
      b.addEventListener('click', () => { if (ok) { if (this.onChapter) this.onChapter(n); } else Sfx.play('ng'); });
      list.appendChild(b);
    }
  },
};
