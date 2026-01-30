// Elements
const setupArea = document.getElementById('setup-area');
const typingArea = document.getElementById('typing-area');
const sourceTextInput = document.getElementById('source-text');
const startBtn = document.getElementById('start-btn');
const changeTextBtn = document.getElementById('change-text-btn');

const sentenceDisplay = document.getElementById('sentence-display');
const typingInput = document.getElementById('typing-input');
const progressDisplay = document.getElementById('progress');
const messageArea = document.getElementById('message-area');
const wpmDisplay = document.getElementById('wpm-display');
const resultArea = document.getElementById('result-area');
const avgWpmDisplay = document.getElementById('avg-wpm');
const restartBtn = document.getElementById('restart-btn');

// State
let sentences = [];
let currentSentenceIndex = 0;
let currentSentence = "";
let isTyped = false;
let isComposing = false;
let startTime = null;
let totalCharsTyped = 0; // Cumulative chars from previous sentences

// Persistence Keys
const STORAGE_TEXT_KEY = 'typing_practice_text';
const STORAGE_INDEX_KEY = 'typing_practice_index';

// Default Text (if nothing saved)
const DEFAULT_TEXT =
    `타자 연습은 재미있습니다.
빠르게 치는 것보다 정확하게 치는 것이 중요합니다.
매일 꾸준히 연습하면 실력이 늅니다.
푸른 하늘 은하수 하얀 쪽배엔 계수나무 한 나무 토끼 한 마리.
아름다운 우리말을 사랑합시다.
성공은 수많은 실패 끝에 찾아옵니다.
천 리 길도 한 걸음부터 시작입니다.`;

function init() {
    loadPersistence();
    addEventListeners();
}

function addEventListeners() {
    // Setup Phase
    startBtn.addEventListener('click', startPractice);
    changeTextBtn.addEventListener('click', resetToSetup);
    restartBtn.addEventListener('click', restartPractice);

    // Typing Phase
    typingInput.addEventListener('compositionstart', () => isComposing = true);
    typingInput.addEventListener('compositionend', () => {
        isComposing = false;
        handleInput();
    });
    typingInput.addEventListener('input', handleInput);
    typingInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') e.preventDefault();
    });
}

function loadPersistence() {
    const savedText = localStorage.getItem(STORAGE_TEXT_KEY);
    const savedIndex = localStorage.getItem(STORAGE_INDEX_KEY);

    if (savedText) {
        // Restore text to input
        sourceTextInput.value = savedText;

        // Parse sentences
        sentences = parseSentences(savedText);

        // Restore progress
        currentSentenceIndex = savedIndex ? parseInt(savedIndex, 10) : 0;

        // Validate index
        if (currentSentenceIndex >= sentences.length) {
            currentSentenceIndex = 0;
        }

        // Auto-start if we have valid data
        showTypingArea();
        loadSentence();
    } else {
        // No saved text, show setup with default placeholder
        sourceTextInput.value = DEFAULT_TEXT;
        showSetupArea();
    }
}

function parseSentences(text) {
    const matches = text.match(/[^.?!\n]+(?:[.?!]+)?/g);
    if (!matches) return [];
    return matches.map(s => s.trim()).filter(s => s.length > 0);
}

function normalizeChar(char) {
    if (!char) return char;
    // Replace smart quotes with straight quotes
    const map = {
        '“': '"',
        '”': '"',
        '‘': "'",
        '’': "'"
    };
    return map[char] || char;
}

function normalizeString(str) {
    return str.split('').map(normalizeChar).join('');
}

function startPractice() {
    const text = sourceTextInput.value.trim();
    if (!text) {
        alert("Please enter some text to practice.");
        return;
    }

    const newSentences = parseSentences(text);
    if (newSentences.length === 0) return;

    const savedText = localStorage.getItem(STORAGE_TEXT_KEY);
    if (savedText !== text) {
        currentSentenceIndex = 0;
        localStorage.setItem(STORAGE_TEXT_KEY, text);
        localStorage.setItem(STORAGE_INDEX_KEY, 0);
    }

    sentences = newSentences;

    // Reset Session Stats
    startTime = null;
    totalCharsTyped = 0;

    showTypingArea();
    loadSentence();
}

function resetToSetup() {
    showSetupArea();
}

function showSetupArea() {
    setupArea.classList.remove('hidden');
    typingArea.classList.add('hidden');
    resultArea.classList.add('hidden');
    sourceTextInput.focus();
}

function showTypingArea() {
    setupArea.classList.add('hidden');
    resultArea.classList.add('hidden');
    typingArea.classList.remove('hidden');
    typingInput.focus();
}

function loadSentence() {
    currentSentence = sentences[currentSentenceIndex].normalize('NFC');
    progressDisplay.textContent = `${currentSentenceIndex + 1} / ${sentences.length}`;

    // Reset display
    sentenceDisplay.innerHTML = '';
    typingInput.value = '';
    typingInput.focus();
    messageArea.textContent = '';
    isComposing = false;

    if (wpmDisplay) wpmDisplay.textContent = '0';

    // Create spans
    currentSentence.split('').forEach(char => {
        const span = document.createElement('span');
        span.textContent = char;
        sentenceDisplay.appendChild(span);
    });

    // Highlight first char
    if (sentenceDisplay.firstChild) {
        sentenceDisplay.firstChild.classList.add('current');
    }
}

function handleInput() {
    const inputVal = typingInput.value.normalize('NFC');
    const spans = sentenceDisplay.querySelectorAll('span');
    const arrayInput = inputVal.split('');

    // WPM Calculation (Session Average)
    if (startTime === null && inputVal.length > 0) {
        startTime = new Date();
    }
    if (startTime && inputVal.length > 0) {
        const timeElapsed = (new Date() - startTime) / 60000;
        const currentSessionChars = totalCharsTyped + inputVal.length;
        const wpm = timeElapsed > 0 ? Math.round((currentSessionChars / 5) / timeElapsed) : 0;
        if (wpmDisplay) wpmDisplay.textContent = wpm;
    }

    isTyped = true;
    let errors = false;

    spans.forEach((span, index) => {
        const char = arrayInput[index];
        const targetChar = span.textContent;

        span.classList.remove('correct', 'incorrect', 'current');

        if (char == null) {
            if (index === arrayInput.length) {
                span.classList.add('current');
            }
        } else if (normalizeChar(char) === normalizeChar(targetChar)) {
            span.classList.add('correct');
        } else {
            if (isComposing && index === arrayInput.length - 1) {
                span.classList.add('current');
            } else {
                span.classList.add('incorrect');
                errors = true;
            }
        }
    });

    if (errors) {
        messageArea.textContent = "Oops! Keep going.";
    } else {
        messageArea.textContent = "";
    }

    // Check completion
    if (normalizeString(inputVal) === normalizeString(currentSentence)) {
        if (currentSentenceIndex < sentences.length - 1) {
            totalCharsTyped += currentSentence.length;
            currentSentenceIndex++;
            saveProgress();

            messageArea.textContent = "Great! Next sentence...";
            messageArea.style.color = "var(--success-color)";
            typingInput.disabled = true;

            setTimeout(() => {
                loadSentence();
                typingInput.disabled = false;
                messageArea.style.color = "";
            }, 500);
        } else {
            finishPractice();
        }
    }
}

function saveProgress() {
    localStorage.setItem(STORAGE_INDEX_KEY, currentSentenceIndex);
}

function finishPractice() {
    let finalWpm = 0;
    if (startTime) {
        const timeElapsed = (new Date() - startTime) / 60000;
        const totalChars = totalCharsTyped + currentSentence.length;
        finalWpm = timeElapsed > 0 ? Math.round((totalChars / 5) / timeElapsed) : 0;
    }

    currentSentenceIndex = 0;
    saveProgress();

    typingArea.classList.add('hidden');
    resultArea.classList.remove('hidden');
    avgWpmDisplay.textContent = finalWpm;
}

function restartPractice() {
    startPractice();
}

init();
