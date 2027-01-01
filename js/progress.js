const CSV_PATH_500 = "../data/toeic500語彙.csv";
const CSV_PATH_650 = "../data/toeic650語彙.csv";
const CSV_PATH_800 = "../data/toeic800語彙.csv";
const CSV_PATH_950 = "../data/toeic950語彙.csv";

const STORAGE_KEY_500 = "toeic500_sorting_v1";
const STORAGE_KEY_650 = "toeic650_sorting_v1";
const STORAGE_KEY_800 = "toeic800_sorting_v1";
const STORAGE_KEY_950 = "toeic950_sorting_v1";

// CSV読み込み
async function loadProgressCSV(path) {
    const response = await fetch(path);
    if (!response.ok) {
        throw new Error("CSVの読み込みに失敗しました");
    }

    const text = await response.text();
    return parseProgressCSV(text);
}

// CSV解析
function parseProgressCSV(text) {
    const rows = text.trim().split(/\r?\n/);
    const headers = rows.shift().split(",").map(v => v.trim());

    return rows.map(row => {
        const values = row.split(",");
        const item = {};

        headers.forEach((header, index) => {
            item[header] = (values[index] || "").trim();
        });

        return item;
    });
}

// 習得率表示
function updateProgress(known, total, barId, textId) {
    const rate = total === 0 ? 0 :
        Math.round(known / total * 100);

    document.getElementById(barId).style.width = `${rate}%`;
    document.getElementById(textId).textContent = `${rate}%`;
}

// 進捗状況を読み込む
async function showProgress() {
    const [vocabulary500, vocabulary650, vocabulary800, vocabulary950] = await Promise.all([
        loadProgressCSV(CSV_PATH_500),
        loadProgressCSV(CSV_PATH_650),
        loadProgressCSV(CSV_PATH_800),
        loadProgressCSV(CSV_PATH_950),
    ]);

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

    const known500 = Object.values(results500).filter(v => v === true).length;
    const known650 = Object.values(results650).filter(v => v === true).length;
    const known800 = Object.values(results800).filter(v => v === true).length;
    const known950 = Object.values(results950).filter(v => v === true).length;

    updateProgress(
        known500 + known650 + known800 + known950,
        vocabulary500.length + vocabulary650.length + vocabulary800.length + vocabulary950.length,
        "total-progress",
        "total-progress-text"
    );

    updateProgress(
        known500,
        vocabulary500.length,
        "progress-500",
        "progress-500-text"
    );

    updateProgress(
        known650,
        vocabulary650.length,
        "progress-650",
        "progress-650-text"
    );

    updateProgress(
        known800,
        vocabulary800.length,
        "progress-800",
        "progress-800-text"
    );

    updateProgress(
        known950,
        vocabulary950.length,
        "progress-950",
        "progress-950-text"
    );
}

showProgress();