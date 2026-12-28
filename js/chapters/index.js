// 章の一覧。章を足すときは、chNN.js を作って ここに2行(import と CHAPTERS)足すだけ。
import ch01 from './ch01.js';
import ch02 from './ch02.js';
import ch03 from './ch03.js';

// 番号 → 章の設定(まだ無い章は null)
export const CHAPTERS = { 1: ch01, 2: ch02, 3: ch03 };

// 章えらびに出す名前(10章ぶん。設計書 5-2)
export const CHAPTER_NAMES = ['', 'そうげん', 'もり', 'どうくつ', 'はかば', 'かざん', 'こおりのどうくつ', 'てんくう', 'やみのもり', 'しろのまえ', 'まおうのしろ'];
