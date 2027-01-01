
const REVIEW_COUNT_KEY = "toeic_review_count_v1";
const CSV_PATH_500 = "../data/toeic500語彙.csv";
const CSV_PATH_650 = "../data/toeic650語彙.csv";
const CSV_PATH_800 = "../data/toeic800語彙.csv";
const CSV_PATH_950 = "../data/toeic950語彙.csv";

const STORAGE_KEY_500 = "toeic500_sorting_v1";
const STORAGE_KEY_650 = "toeic650_sorting_v1";
const STORAGE_KEY_800 = "toeic800_sorting_v1";
const STORAGE_KEY_950 = "toeic950_sorting_v1";

let questions = [];
let currentIndex = 0;
let correctCount = 0;
let answered = false;

// CSVを読み込む
async function loadCSV(path) {
    const response = await fetch(path);

    if (!response.ok) {
        throw new Error("CSVを読み込めませんでした: " + path);
    }

    const text = await response.text();
    return parseCSV(text);
}

// CSVを解析する
function parseCSV(text) {
    const rows = [];
    let row = [];
    let value = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (char === '"') {
            if (inQuotes && text[i + 1] === '"') {
                value += '"';
                i++;
            } else {
                inQuotes = !inQuotes;
            }
        } else if (char === "," && !inQuotes) {
            row.push(value);
            value = "";
        } else if ((char === "\n" || char === "\r") && !inQuotes) {
            if (char === "\r" && text[i + 1] === "\n") {
                i++;
            }

            row.push(value);
            if (row.some(cell => cell.trim() !== "")) {
                rows.push(row);
            }

            row = [];
            value = "";
        } else {
            value += char;
        }
    }

    row.push(value);

    if (row.some(cell => cell.trim() !== "")) {
        rows.push(row);
    }

    const headers = rows.shift().map(header => header.trim());

    return rows.map(row => {
        const item = {};

        headers.forEach((header, index) => {
            item[header] = (row[index] || "").trim();
        });

        return item;
    });
}

// 知らない単語だけを抽出
function getUnknownWords(vocabulary, storageKey) {
    const saved = JSON.parse(
        localStorage.getItem(storageKey) || "{}"
    );

    const results = saved.results || {};

    return vocabulary.filter(item => {
        return results[item.word] === false;
    });
}

// 復習回数を記録
function recordReview(word) {
    const reviewCounts = JSON.parse(
        localStorage.getItem(REVIEW_COUNT_KEY) || "{}"
    );

    reviewCounts[word] = (reviewCounts[word] || 0) + 1;

    localStorage.setItem(
        REVIEW_COUNT_KEY,
        JSON.stringify(reviewCounts)
    );
}

// 配列をシャッフル
function shuffle(array) {
    return [...array].sort(() => Math.random() - 0.5);
}

// 問題を作る

function createQuestions(vocabulary) {
    // 日本語訳をすべて取得
    const allMeanings = [
        ...new Set(
            vocabulary
                .map(item => item.meanings?.trim())
                .filter(meaning => meaning)
        )
    ];

    const result = [];

    vocabulary.forEach(item => {
        const answer = item.meanings?.trim();

        if (!item.word || !answer) return;

        // 正解以外の選択肢を3つ取得
        const wrongChoices = shuffle(
            allMeanings.filter(meaning => meaning !== answer)
        ).slice(0, 3);

        if (wrongChoices.length < 3) return;

        result.push({
            word: item.word.trim(),
            answer: answer,
            choices: shuffle([
                answer,
                ...wrongChoices
            ])
        });
    });

    return result;
}


// 問題を表示
function showQuestion() {
    answered = false;

    const question = questions[currentIndex];

    document.getElementById("question-count").textContent =
        `${currentIndex + 1} / ${questions.length} 問目`;

    document.getElementById("question").textContent =
        question.word;

    document.getElementById("feedback").textContent = "";

    document.getElementById("next-button").hidden = true;

    const choicesArea = document.getElementById("choices");
    choicesArea.innerHTML = "";

    question.choices.forEach(choice => {
        const button = document.createElement("button");

        button.textContent = choice;
        button.className = "choice-button";
        console.log("表示する選択肢:", button.textContent);

        button.addEventListener("click", () => {
            checkAnswer(choice, button);
        });

        choicesArea.appendChild(button);
    });
}

// 正誤判定
function checkAnswer(selected, selectedButton) {
    if (answered) return;

    answered = true;

    const question = questions[currentIndex];
    recordReview(question.word);
    const buttons = document.querySelectorAll(".choice-button");

    buttons.forEach(button => {
        button.disabled = true;

        if (button.textContent === question.answer) {
            button.classList.add("correct");
        }
    });

    const feedback = document.getElementById("feedback");

    if (selected === question.answer) {
        correctCount++;
        feedback.textContent = "正解！";
        feedback.style.color = "green";
    } else {
        selectedButton.classList.add("incorrect");
        feedback.textContent =
            `不正解。正解は「${question.answer}」です。`;
        feedback.style.color = "red";
    }

    document.getElementById("next-button").hidden = false;
}

// 次の問題
function nextQuestion() {
    currentIndex++;

    if (currentIndex < questions.length) {
        showQuestion();
    } else {
        showResult();
    }
}

// 結果表示
function showResult() {
    document.getElementById("quiz-area").hidden = true;
    document.getElementById("result-area").hidden = false;

    const rate = Math.round(
        correctCount / questions.length * 100
    );

    document.getElementById("result-score").textContent =
        `${correctCount} / ${questions.length} 問正解`;

    document.getElementById("result-rate").textContent =
        `正答率：${rate}%`;
}

// テスト開始
async function startTest() {
    try {
        const [vocabulary500, vocabulary650, vocabulary800, vocabulary950] = await Promise.all([
            loadCSV(CSV_PATH_500),
            loadCSV(CSV_PATH_650),
            loadCSV(CSV_PATH_800),
            loadCSV(CSV_PATH_950)
        ]);
        console.log(
            "単語と意味：",
            vocabulary500.slice(0, 5).map(item => ({
                word: item.word,
                meanings: item.meanings
            }))
        );
        const unknown500 = getUnknownWords(
            vocabulary500,
            STORAGE_KEY_500
        );

        const unknown650 = getUnknownWords(
            vocabulary650,
            STORAGE_KEY_650
        );

        const unknown800 = getUnknownWords(
            vocabulary800,
            STORAGE_KEY_800
        );

        const unknown950 = getUnknownWords(
            vocabulary950,
            STORAGE_KEY_950
        );

        const unknownWords = [
            ...unknown500,
            ...unknown650,
            ...unknown800,
            ...unknown950
        ];

        // 復習回数を取得
        const reviewCounts = JSON.parse(
            localStorage.getItem(REVIEW_COUNT_KEY) || "{}"
        );

        // 復習回数が少ない順に並べる
        const sortedWords = [...unknownWords].sort((a, b) => {
            const countA = reviewCounts[a.word] || 0;
            const countB = reviewCounts[b.word] || 0;

                // 回数が同じならランダム
                if (countA === countB) {
                    return Math.random() - 0.5;
                }

        return countA - countB;
        });

        // 問題を作成して20問に制限
        questions = createQuestions(sortedWords).slice(0, 20);

        console.log("今回の問題：", questions);

        if (questions.length === 0) {
            document.getElementById("question").textContent =
                "テストできる単語がありません。";
            document.getElementById("question-count").textContent =
                "NOTEに知らない単語を登録してください。";
            document.getElementById("choices").innerHTML = "";
            return;
        }

        showQuestion();

    } catch (error) {
        console.error(error);
        document.getElementById("question").textContent =
            "データの読み込みに失敗しました。";
    }
}

// ボタン設定
document.getElementById("next-button")
    .addEventListener("click", nextQuestion);

startTest();
