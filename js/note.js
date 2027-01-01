const CSV_PATH_500 = "../data/toeic500語彙.csv";
const CSV_PATH_650 = "../data/toeic650語彙.csv";
const CSV_PATH_800 = "../data/toeic800語彙.csv";
const CSV_PATH_950 = "../data/toeic950語彙.csv";

const STORAGE_KEY_500 = "toeic500_sorting_v1";
const STORAGE_KEY_650 = "toeic650_sorting_v1";
const STORAGE_KEY_800 = "toeic800_sorting_v1";
const STORAGE_KEY_950 = "toeic950_sorting_v1";

let vocabulary = [];

// CSVを読み込む
async function loadVocabulary() {
    try {
        const [response500, response650, response800, response950] = await Promise.all([
            fetch(CSV_PATH_500),
            fetch(CSV_PATH_650),
            fetch(CSV_PATH_800),
            fetch(CSV_PATH_950),
        ]);

        if (
            !response500.ok ||
            !response650.ok ||
            !response800.ok ||
            !response950.ok
        ) {
            throw new Error("CSVを読み込めませんでした");
        }

        const [csv500, csv650, csv800, csv950] = await Promise.all([
            response500.text(),
            response650.text(),
            response800.text(),
            response950.text(),
        ]);

        const vocabulary500 = parseCSV(csv500);
        const vocabulary650 = parseCSV(csv650);
        const vocabulary800 = parseCSV(csv800);
        const vocabulary950 = parseCSV(csv950);

        showNote(vocabulary500, vocabulary650, vocabulary800, vocabulary950);

    } catch (error) {
        document.getElementById("unknown-list").textContent =
            "単語データの読み込みに失敗しました。";
        console.error(error);
    }
}

// CSV解析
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

    const headers = rows.shift().map(header =>
        header.trim().replace(/^\uFEFF/, "")
    );

    return rows.map(row => {
        const item = {};

        headers.forEach((header, index) => {
            item[header] = (row[index] || "").trim();
        });

        return item;
    }).filter(item => item.word);
}

// 習得状況を進捗バーに反映
function updateProgress(known, total, barId, textId) {
    const rate = total === 0
        ? 0
        : Math.round(known / total * 100);

    document.getElementById(barId).style.width =
        `${rate}%`;

    document.getElementById(textId).textContent =
        `${rate}%`;
}

// NOTEを表示
function showNote(vocabulary500, vocabulary650, vocabulary800, vocabulary950) {
    const results500 = JSON.parse(
        localStorage.getItem(STORAGE_KEY_500) || "{}"
    ).results || {};

    const results650 = JSON.parse(
        localStorage.getItem(STORAGE_KEY_650) || "{}"
    ).results || {};

    const results800 = JSON.parse(
        localStorage.getItem(STORAGE_KEY_800) || "{}"
    ).results || {};

    const results950 = JSON.parse(
        localStorage.getItem(STORAGE_KEY_950) || "{}"
    ).results || {};

    const REVIEW_COUNT_KEY = "toeic_review_count_v1";

    const reviewCounts = JSON.parse(
        localStorage.getItem(REVIEW_COUNT_KEY) || "{}"
    );

    const known500 = Object.values(results500).filter(v => v === true).length;
    const unknown500 = Object.values(results500).filter(v => v === false).length;

    const known650 = Object.values(results650).filter(v => v === true).length;
    const unknown650 = Object.values(results650).filter(v => v === false).length;

    const known800 = Object.values(results800).filter(v => v === true).length;
    const unknown800 = Object.values(results800).filter(v => v === false).length;

    const known950 = Object.values(results950).filter(v => v === true).length;
    const unknown950 = Object.values(results950).filter(v => v === false).length;

    // 習得状況を更新
const total500 = vocabulary500.length;
const total650 = vocabulary650.length;
const total800 = vocabulary800.length;
const total950 = vocabulary950.length;

const totalKnown = known500 + known650 + known800 + known950;
const totalWords = total500 + total650 + total800 + total950;

updateProgress(
    totalKnown,
    totalWords,
    "total-progress",
    "total-progress-text"
);

updateProgress(
    known500,
    total500,
    "progress-500",
    "progress-500-text"
);

updateProgress(
    known650,
    total650,
    "progress-650",
    "progress-650-text"
);

updateProgress(
    known800,
    total800,
    "progress-800",
    "progress-800-text"
);

updateProgress(
    known950,
    total950,
    "progress-950",
    "progress-950-text"
);




    // 知らない単語を500点・650点から集める
    const allUnknown = [
        ...vocabulary500
            .filter(item => results500[item.word] === false)
            .map(item => ({ ...item, level: "500" })),

        ...vocabulary650
            .filter(item => results650[item.word] === false)
            .map(item => ({ ...item, level: "650" })),
        
        ...vocabulary800
            .filter(item => results800[item.word] === false)
            .map(item => ({ ...item, level: "800" })),
        
        ...vocabulary950
            .filter(item => results950[item.word] === false)
            .map(item => ({ ...item, level: "950" }))
    ];

    // 知らない単語がない場合
    if (allUnknown.length === 0) {
        list.textContent = "知らない単語はありません。";
        return;
    }

    document.getElementById("unknown-count").textContent =
        `500点：${unknown500}語 / 650点：${unknown650}語 / 800点：${unknown800}語 / 950点：${unknown950}語`;

    const list = document.getElementById("unknown-list");
    list.innerHTML = "";


    
    const table = document.createElement("table");
    table.className = "note-table";

    // 表の見出し
    const thead = document.createElement("thead");
    thead.innerHTML = `
        <tr>
            <th>レベル</th>
            <th>英単語</th>
            <th>発音</th>
            <th>意味</th>
            <th>復習回数</th>
        </tr>
    `;
    table.appendChild(thead);

    // 単語一覧
    const tbody = document.createElement("tbody");

    allUnknown.forEach(item => {
        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td class="level">TOEIC${item.level}</td>
            <td class="word"></td>
            <td></td>
            <td></td>
            <td></td>
        `;

        tr.children[1].textContent = item.word;
        tr.children[2].textContent = item.pronunciation || "";
        tr.children[3].textContent = item.meanings || "";
        tr.children[4].textContent = `${reviewCounts[item.word] || 0}回`;

        tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    list.appendChild(table);

    }

loadVocabulary();
