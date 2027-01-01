
const CSV_PATH = "../data/TOEIC中級50問.csv";

let questions = [];
let currentIndex = 0;
let correctCount = 0;
let answered = false;

// CSV読み込み
async function loadQuestions() {
    try {
        const response = await fetch(CSV_PATH);

        if (!response.ok) {
            throw new Error("CSVを読み込めませんでした");
        }

        const text = await response.text();
        const rows = parseCSV(text);

        questions = shuffle(rows)
            .slice(0, 20)
            .map(row => ({
                sentence: row[0],
                choices: row.slice(1, 5),
                answer: row[5].trim().toUpperCase()
            }));

        if (questions.length === 0) {
            throw new Error("問題データがありません");
        }

        showQuestion();

    } catch (error) {
        console.error(error);
        document.getElementById("question").textContent =
            "問題の読み込みに失敗しました。";
    }
}

// CSV解析（カンマ・引用符に対応）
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
        } else if (
            (char === "\n" || char === "\r") &&
            !inQuotes
        ) {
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

    return rows;
}

// シャッフル
function shuffle(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
}

// 問題表示
function showQuestion() {
    answered = false;

    const question = questions[currentIndex];

    document.getElementById("question-count").textContent =
        `${currentIndex + 1} / ${questions.length} 問目`;

    document.getElementById("question").textContent =
        question.sentence;

    document.getElementById("feedback").textContent = "";

    document.getElementById("next-button").hidden = true;

    const choicesArea = document.getElementById("choices");
    choicesArea.innerHTML = "";

    question.choices.forEach((choice, index) => {
        const button = document.createElement("button");

        const label = ["A", "B", "C", "D"][index];

        button.textContent = ` ${choice}`;
        button.className = "choice-button";

        button.addEventListener("click", () => {
            checkAnswer(label, button);
        });

        choicesArea.appendChild(button);
    });
}

// 正誤判定
function checkAnswer(selected, selectedButton) {
    if (answered) return;

    answered = true;

    const question = questions[currentIndex];
    const buttons = document.querySelectorAll(".choice-button");

    buttons.forEach((button, index) => {
        button.disabled = true;

        const label = ["A", "B", "C", "D"][index];

        // 正解の選択肢を緑色にする
        if (label === question.answer) {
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
            `不正解。正解は ${question.answer} です。`;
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

// ボタン設定
document.getElementById("next-button")
    .addEventListener("click", nextQuestion);

// 開始
loadQuestions();
