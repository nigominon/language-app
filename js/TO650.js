
const CSV_PATH = "../data/toeic650語彙.csv";
const STORAGE_KEY = "toeic650_sorting_v1";

let vocabulary = [];
let order = [];
let currentIndex = 0;
let results = {};

// CSVを読み込む
// CSVを読み込む
async function loadVocabulary() {
    try {
        const response = await fetch(CSV_PATH);

        if (!response.ok) {
            throw new Error("CSVファイルを読み込めませんでした");
        }

        const csvText = await response.text();
        vocabulary = parseCSV(csvText);

        if (vocabulary.length === 0) {
            throw new Error("単語データがありません");
        }

        loadProgress();

        if (order.length === 0) {
            order = vocabulary.map((_, index) => index);
            shuffle(order);
        }

        showNextWord();

    } catch (error) {
        document.getElementById("word").textContent = "読み込みエラー";
        document.getElementById("message").textContent =
            error.message + "。CSVの場所を確認してください。";
        console.error(error);
    }
}

// CSVを解析する
function parseCSV(text) {
    const rows = [];
    let row = [];
    let value = "";
    let insideQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (char === '"') {
            if (insideQuotes && text[i + 1] === '"') {
                value += '"';
                i++;
            } else {
                insideQuotes = !insideQuotes;
            }
        } else if (char === "," && !insideQuotes) {
            row.push(value);
            value = "";
        } else if ((char === "\n" || char === "\r") && !insideQuotes) {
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

    if (value !== "" || row.length > 0) {
        row.push(value);
        rows.push(row);
    }

    const headers = rows.shift().map(h => h.trim().replace(/^\uFEFF/, ""));
    return rows.map(row => {
        const item = {};
        headers.forEach((header, index) => {
            item[header] = (row[index] || "").trim();
        });
        return item;
    }).filter(item => item.word && item.meanings);
}

// 保存データを読み込む
function loadProgress() {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
        try {
            const data = JSON.parse(saved);

            results = data.results || {};
            currentIndex = data.currentIndex || 0;

            if (
                Array.isArray(data.order) &&
                data.order.length === vocabulary.length &&
                data.order.every(
                    index => Number.isInteger(index) &&
                    index >= 0 &&
                    index < vocabulary.length
                ) &&
                new Set(data.order).size === vocabulary.length
            ) {
                order = data.order;
            } else {
                order = [];
                currentIndex = 0;
                results = {};
            }
        } catch (error) {
            console.error("保存データの読み込みに失敗しました", error);
            results = {};
            order = [];
            currentIndex = 0;
        }
    }
}

// 保存する
function saveProgress() {
    const data = {
        order: order,
        currentIndex: currentIndex,
        results: results
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// 単語をランダムに並べる
function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// 次の単語を表示
function showNextWord() {
    // すでに判定した単語は飛ばす
    while (
        currentIndex < order.length &&
        results[vocabulary[order[currentIndex]].word] !== undefined
    ) {
        currentIndex++;
    }

    saveProgress();
    updateProgress();

    if (currentIndex >= order.length) {
        showCompletion();
        return;
    }

    const item = vocabulary[order[currentIndex]];

    document.getElementById("word").textContent = item.word;
    document.getElementById("pronunciation").textContent =
        item.pronunciation;

    const meaning = document.getElementById("meaning");
    meaning.textContent = item.meanings;
    meaning.hidden = true;

    document.getElementById("show-meaning").disabled = false;
    document.getElementById("known-button").disabled = true;
    document.getElementById("unknown-button").disabled = true;

    document.getElementById("message").textContent = "";
}

// 意味を表示
function showMeaning() {
    document.getElementById("meaning").hidden = false;

    document.getElementById("known-button").disabled = false;
    document.getElementById("unknown-button").disabled = false;
    document.getElementById("show-meaning").disabled = true;
}

// 判定を保存
function judgeWord(known) {
    const item = vocabulary[order[currentIndex]];

    results[item.word] = known;

    currentIndex++;

    saveProgress();
    showNextWord();
}

// 進捗を更新
function updateProgress() {
    const total = vocabulary.length;
    const knownCount = Object.values(results).filter(v => v === true).length;
    const unknownCount = Object.values(results).filter(v => v === false).length;
    const judgedCount = knownCount + unknownCount;

    const percent = total === 0 ? 0 : judgedCount / total * 100;

    document.getElementById("progress").textContent =
        `${judgedCount} / ${total} 語 判定済み`;

    document.getElementById("progress-fill").style.width =
        percent + "%";
}

// 完了画面
function showCompletion() {
    document.getElementById("word").textContent = "仕分け完了！";
    document.getElementById("pronunciation").textContent = "";

    document.getElementById("meaning").hidden = true;
    document.getElementById("show-meaning").hidden = true;
    document.getElementById("known-button").hidden = true;
    document.getElementById("unknown-button").hidden = true;

    const knownCount = Object.values(results).filter(v => v === true).length;
    const unknownCount = Object.values(results).filter(v => v === false).length;

    document.getElementById("message").textContent =
        `知っている：${knownCount}語 / 知らない：${unknownCount}語`;

    document.getElementById("progress").textContent =
        `${vocabulary.length} / ${vocabulary.length} 語 判定済み`;
}

// ボタンの動作
document.getElementById("show-meaning").addEventListener("click", showMeaning);

document.getElementById("known-button").addEventListener("click", () => {
    judgeWord(true);
});

document.getElementById("unknown-button").addEventListener("click", () => {
    judgeWord(false);
});

// 開始
loadVocabulary();
