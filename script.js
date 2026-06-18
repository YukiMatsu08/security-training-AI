// ==========================================================================
// 3. 学習・クイズのステータス管理（初期値の自動生成）
// ==========================================================================
let userProgress = {};
chapterData.forEach(ch => {
  userProgress[ch.id] = { count: 0, time: 0 };
});

let correctCount = 0;
let currentChapter = null;
let studyTimer = null;
let currentUserName = "";
let quizStatus = "未受験"; // 未受験, 合格, 不合格

// ==========================================================================
// 4. HTML要素の取得
// ==========================================================================
const screenStart = document.getElementById('screen-start');
const screenMenu  = document.getElementById('screen-menu');
const screenStudy = document.getElementById('screen-study');
const screenQuiz  = document.getElementById('screen-quiz');

const inputUserName     = document.getElementById('user-name');
const btnStart          = document.getElementById('btn-start');
const displayUserName   = document.getElementById('display-user-name');

const studyChapterTitle = document.getElementById('study-chapter-title');
const studyImage        = document.getElementById('study-image');
const studyDescription  = document.getElementById('study-description');
const btnBackToMenu      = document.getElementById('btn-back-to-menu');
const btnCompleteChapter = document.getElementById('btn-complete-chapter');

// クイズ画面の要素
const quizResultSummary  = document.getElementById('quiz-result-summary');
const correctCountDisplay = document.getElementById('correct-count-display');
const resultMessage      = document.getElementById('result-message');
const btnFinishQuiz      = document.getElementById('btn-finish-quiz');
const btnGotoQuiz        = document.getElementById('btn-goto-quiz');
const quizStatusBadge    = document.getElementById('quiz-status-badge');

// ==========================================================================
// 5. アプリ起動時のデータ読み込み（LocalStorageからの復元）
// ==========================================================================
window.addEventListener('DOMContentLoaded', () => {
  // 動的テキストの初期反映
  initDynamicHeadings();
  // メニューテーブルの骨組みを生成
  buildMenuTable();

  const savedName = localStorage.getItem('security_user_name');
  const savedProgress = localStorage.getItem('security_user_progress');
  const savedQuizStatus = localStorage.getItem('security_quiz_status');

  if (savedProgress) {
    // 既存のセーブデータがある場合はマージ（新章が追加された場合への配慮）
    const parsed = JSON.parse(savedProgress);
    Object.keys(userProgress).forEach(id => {
      if (parsed[id]) userProgress[id] = parsed[id];
    });
  }
  if (savedQuizStatus) {
    quizStatus = savedQuizStatus;
  }

  if (savedName) {
    currentUserName = savedName;
    displayUserName.textContent = currentUserName;
    screenStart.style.style.display = 'none';
    screenMenu.style.display  = 'block';
    updateMenuTable();
    updateQuizBadgeUI();
  }
});

// タイトル等の初期反映
function initDynamicHeadings() {
  document.title = `${courseConfig.title}：${courseConfig.edition}`;
  document.getElementById('config-subtitle').textContent = courseConfig.subtitle;
  document.getElementById('config-title').innerHTML = `${courseConfig.title}<br><span class="highlight">${courseConfig.edition}</span>`;
}

// メニューテーブルの動的生成
function buildMenuTable() {
  const tbody = document.getElementById('menu-table-body');
  tbody.innerHTML = ''; // 初期化

  chapterData.forEach(ch => {
    const tr = document.createElement('tr');
    tr.setAttribute('data-chapter', ch.id);
    tr.innerHTML = `
      <td><button class="menu-table-btn">${ch.menuTitle}</button></td>
      <td><span class="count">0</span> 回</td>
      <td><span class="time">0分00秒</span></td>
    `;
    tbody.appendChild(tr);
  });

  // クイズ行を最下部に追加
  const quizTr = document.createElement('tr');
  quizTr.className = 'quiz-row';
  quizTr.innerHTML = `
    <td><button id="btn-goto-quiz" class="menu-table-btn quiz-btn">🏆 理解度チェッククイズ</button></td>
    <td class="text-muted">--</td>
    <td><span id="quiz-status-badge" class="badge status-unvisited">未受験</span></td>
  `;
  tbody.appendChild(quizTr);

  // クイズボタン等の要素を再取得してバインド
  document.getElementById('btn-goto-quiz').addEventListener('click', startQuiz);
  window.quizStatusBadge = document.getElementById('quiz-status-badge');
}

// ==========================================================================
// 6. イベント処理・ロジック
// ==========================================================================

btnStart.addEventListener('click', function() {
  const userName = inputUserName.value.trim();
  if (userName === "") {
    alert("受講を始めるには、お名前を入力してください。");
    return;
  }
  currentUserName = userName;
  displayUserName.textContent = currentUserName;
  
  localStorage.setItem('security_user_name', currentUserName);
  saveProgressToStorage();

  screenStart.style.display = 'none';
  screenMenu.style.display  = 'block';
  updateMenuTable();
  updateQuizBadgeUI();
});

// メニューの「講義ボタン」クリック（デリゲーション）
document.getElementById('menu-table-body').addEventListener('click', function(e) {
  const btn = e.target.closest('.menu-table-btn');
  if (!btn || btn.id === 'btn-goto-quiz') return;

  const tr = btn.closest('tr');
  const chapter = tr.getAttribute('data-chapter');

  if (chapter) {
    startStudy(Number(chapter));
  }
});

btnBackToMenu.addEventListener('click', stopStudy);
btnCompleteChapter.addEventListener('click', stopStudy);
btnFinishQuiz.addEventListener('click', finishQuizAndReturn);

// ==========================================================================
// 7. コントロール関数
// ==========================================================================

function startStudy(chapterId) {
  currentChapter = chapterId;
  const data = chapterData.find(ch => ch.id === chapterId);
  if (!data) return;

  studyChapterTitle.textContent = data.title;
  studyImage.src = data.image;
  studyDescription.textContent = data.description;
  userProgress[chapterId].count += 1;
  saveProgressToStorage();

  screenMenu.style.display  = 'none';
  screenStudy.style.display = 'block';

  studyTimer = setInterval(function() {
    userProgress[chapterId].time += 1;
    if (userProgress[chapterId].time % 10 === 0) {
      saveProgressToStorage();
    }
  }, 1000);
}

function stopStudy() {
  clearInterval(studyTimer);
  studyTimer = null;
  currentChapter = null;
  saveProgressToStorage();
  updateMenuTable();
  screenStudy.style.display = 'none';
  screenMenu.style.display  = 'block';
}

function updateMenuTable() {
  for (let id in userProgress) {
    const tr = document.querySelector(`tr[data-chapter="${id}"]`);
    if (tr) {
      tr.querySelector('.count').textContent = userProgress[id].count;
      const totalSeconds = userProgress[id].time;
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      tr.querySelector('.time').textContent = `${minutes}分${String(seconds).padStart(2, '0')}秒`;
    }
  }
}

function startQuiz() {
  quizResultSummary.style.display = 'none';
  buildQuizList();
  screenMenu.style.display = 'none';
  screenQuiz.style.display = 'block';
  window.scrollTo(0, 0);
}

function buildQuizList() {
  const quizFullList = document.getElementById('quiz-full-list');
  quizFullList.innerHTML = ''; 

  quizData.forEach((quiz, qIndex) => {
    const quizItem = document.createElement('div');
    quizItem.className = 'quiz-item';
    
    const questionPara = document.createElement('p');
    questionPara.className = 'quiz-question-text';
    questionPara.textContent = quiz.question;
    quizItem.appendChild(questionPara);

    const choicesContainer = document.createElement('div');
    choicesContainer.className = 'quiz-choices-container';

    quiz.choices.forEach((choice, cIndex) => {
      const label = document.createElement('label');
      label.className = 'choice-label';

      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = `question-${qIndex}`; 
      radio.value = cIndex;

      label.appendChild(radio);
      label.appendChild(document.createTextNode(choice));
      choicesContainer.appendChild(label);
    });

    quizItem.appendChild(choicesContainer);
    
    const feedbackDiv = document.createElement('div');
    feedbackDiv.id = `feedback-box-${qIndex}`;
    quizItem.appendChild(feedbackDiv);

    quizFullList.appendChild(quizItem);
  });

  const submitBox = document.createElement('div');
  submitBox.className = 'submit-box';
  submitBox.id = 'submit-btn-box';
  
  const submitBtn = document.createElement('button');
  submitBtn.className = 'btn';
  submitBtn.textContent = '解答を送信して採点する';
  submitBtn.addEventListener('click', gradeQuiz); 
  
  submitBox.appendChild(submitBtn);
  quizFullList.appendChild(submitBox);
}

function gradeQuiz() {
  correctCount = 0;
  let allAnswered = true;

  quizData.forEach((quiz, qIndex) => {
    const selected = document.querySelector(`input[name="question-${qIndex}"]:checked`);
    if (!selected) {
      allAnswered = false;
    }
  });

  if (!allAnswered) {
    alert("まだ解答していない問題があります。すべての問題に答えてください。");
    return;
  }

  quizData.forEach((quiz, qIndex) => {
    const selected = document.querySelector(`input[name="question-${qIndex}"]:checked`);
    const answerIndex = Number(selected.value);
    const feedbackDiv = document.getElementById(`feedback-box-${qIndex}`);
    
    feedbackDiv.innerHTML = ''; 
    feedbackDiv.className = 'item-feedback';

    if (answerIndex === quiz.answer) {
      correctCount++;
      feedbackDiv.classList.add('feedback-correct');
      feedbackDiv.innerHTML = `⭕ 正解！ <span class="feedback-commentary">${quiz.explanation}</span>`;
    } else {
      feedbackDiv.classList.add('feedback-incorrect');
      feedbackDiv.innerHTML = `❌ 不正解...（正解は${quiz.answer + 1}番目） <span class="feedback-commentary">${quiz.explanation}</span>`;
    }
  });

  const submitBtnBox = document.getElementById('submit-btn-box');
  if (submitBtnBox) submitBtnBox.style.display = 'none';

  const allRadios = document.querySelectorAll('input[type="radio"]');
  allRadios.forEach(radio => radio.disabled = true);

  correctCountDisplay.textContent = correctCount;
  
  if (correctCount === quizData.length) {
    resultMessage.textContent = "素晴らしい！全問正解です。情報セキュリティの基本がバッチリ身についています！";
    resultMessage.style.color = "#22543d";
    quizStatus = "合格";
  } else {
    resultMessage.textContent = "残念、満点ではありませんでした。各問題の解説を読み直し、もう一度メニューから挑戦してください。";
    resultMessage.style.color = "#742a2a";
    quizStatus = "不合格";
  }

  localStorage.setItem('security_quiz_status', quizStatus);

  quizResultSummary.style.display = 'block';
  quizResultSummary.scrollIntoView({ behavior: 'smooth' });
}

function finishQuizAndReturn() {
  updateQuizBadgeUI();
  screenQuiz.style.display = 'none';
  screenMenu.style.display = 'block';
  window.scrollTo(0, 0);
}

function saveProgressToStorage() {
  localStorage.setItem('security_user_progress', JSON.stringify(userProgress));
}

function updateQuizBadgeUI() {
  const badge = window.quizStatusBadge || document.getElementById('quiz-status-badge');
  if (!badge) return;
  badge.className = 'badge';
  badge.textContent = quizStatus;

  if (quizStatus === '合格') {
    badge.classList.add('status-pass');
  } else if (quizStatus === '不合格') {
    badge.classList.add('status-fail');
  } else {
    badge.classList.add('status-unvisited');
  }
}