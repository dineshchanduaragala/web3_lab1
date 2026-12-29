
// ==========================================
// COMMON UTILITIES
// ==========================================

const $ = (id) => document.getElementById(id);

let toastTimer;
let currentBlockchain = [];

async function api(url, options = {}) {
    const response = await fetch(url, options);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error || "Something went wrong."
        );
    }

    return data;
}

function postJSON(url, body = {}) {
    return api(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
    });
}

function notify(message, isError = false) {
    const toast = $("toast");

    toast.textContent = message;

    toast.className = isError
        ? "toast show error"
        : "toast show";

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.className = "toast";
    }, 3500);
}

function showStatus(id, message, valid) {
    const element = $(id);

    element.textContent = message;

    element.className = valid
        ? "status valid"
        : "status invalid";
}

async function copyHash(id) {
    const hash = $(id).textContent.trim();

    if (!/^[a-f0-9]{64}$/.test(hash)) {
        notify("Generate a hash first.", true);
        return;
    }

    try {
        await navigator.clipboard.writeText(hash);
        notify("Hash copied successfully.");
    } catch {
        notify("Unable to copy hash.", true);
    }
}

// ==========================================
// TASK 1: SHA-256 HASH GENERATOR
// ==========================================

async function generateHash() {
    try {
        const message = $("hashInput").value;

        const result = await postJSON("/api/hash", {
            message
        });

        $("hashOutput").textContent = result.hash;

        $("hashMeta").textContent =
            `Input: ${result.inputBytes} bytes | ` +
            `Output: ${result.bits} bits | ` +
            `${result.hexLength} hexadecimal characters`;

        notify("SHA-256 generated successfully.");

    } catch (error) {
        notify(error.message, true);
    }
}

function clearHash() {
    $("hashInput").value = "";

    $("hashOutput").textContent =
        "Your hash will appear here.";

    $("hashMeta").textContent = "";

    $("hashInput").focus();
}

// ==========================================
// TASK 2: AVALANCHE EFFECT
// ==========================================

function modifyCharacter() {
    const original = Array.from(
        $("originalInput").value
    );

    if (original.length === 0) {
        notify("Enter an original message.", true);
        return;
    }

    original[0] = original[0] === "H" ? "h" : "H";

    $("modifiedInput").value = original.join("");

    notify("One character modified.");
}

function hexToBinary(hex) {
    return Array.from(hex)
        .map((character) =>
            parseInt(character, 16)
                .toString(2)
                .padStart(4, "0")
        )
        .join("");
}

function displayBitGrid(hash1, hash2) {
    const binary1 = hexToBinary(hash1);
    const binary2 = hexToBinary(hash2);

    const grid = $("bitGrid");

    grid.replaceChildren();

    for (let i = 0; i < 256; i++) {
        const bit = document.createElement("div");

        const changed = binary1[i] !== binary2[i];

        bit.className = changed
            ? "bit changed"
            : "bit";

        bit.title =
            `Bit ${i + 1}: ` +
            `${binary1[i]} → ${binary2[i]}`;

        grid.appendChild(bit);
    }
}

async function compareAvalanche() {
    try {
        const original = $("originalInput").value;
        const modified = $("modifiedInput").value;

        const result = await postJSON(
            "/api/avalanche",
            { original, modified }
        );

        $("originalHash").textContent =
            result.originalHash;

        $("modifiedHash").textContent =
            result.modifiedHash;

        $("changedBits").textContent =
            result.changedBits + " / 256";

        $("unchangedBits").textContent =
            result.unchangedBits;

        $("difference").textContent =
            result.percentage + "%";

        $("avalancheProgress").style.width =
            result.percentage + "%";

        displayBitGrid(
            result.originalHash,
            result.modifiedHash
        );

        showStatus(
            "avalancheStatus",
            result.equal
                ? "Both hashes are identical."
                : `${result.changedBits} bits changed. ` +
                  `Difference: ${result.percentage}%.`,
            !result.equal
        );

    } catch (error) {
        notify(error.message, true);
    }
}

// ==========================================
// TASK 3: FILE HASHING
// ==========================================

async function generateFileHash() {
    try {
        const file = $("fileInput").files[0];

        if (!file) {
            throw new Error("Please select a text file.");
        }

        if (!file.name.toLowerCase().endsWith(".txt")) {
            throw new Error("Only .txt files are allowed.");
        }

        if (file.size > 10 * 1024 * 1024) {
            throw new Error("File must not exceed 10 MB.");
        }

        const formData = new FormData();

        formData.append("file", file);

        const result = await api("/api/file-hash", {
            method: "POST",
            body: formData
        });

        $("fileDetails").textContent =
            `File: ${result.fileName} | ` +
            `Size: ${result.fileSize} bytes`;

        $("fileHash").textContent = result.hash;

        notify("File hash generated successfully.");

    } catch (error) {
        notify(error.message, true);
    }
}

// ==========================================
// TASK 4: PERFORMANCE TEST
// ==========================================

function displayPerformanceChart(results) {
    const chart = $("performanceChart");

    chart.replaceChildren();

    const maximum = Math.max(
        ...results.map((item) => Number(item.time)),
        0.0001
    );

    results.forEach((item) => {
        const row = document.createElement("div");
        row.className = "chart-row";

        const label = document.createElement("span");
        label.textContent = item.size;

        const track = document.createElement("div");
        track.className = "chart-track";

        const bar = document.createElement("div");
        bar.className = "chart-bar";

        bar.style.width =
            (Number(item.time) / maximum) * 100 + "%";

        const value = document.createElement("span");
        value.textContent = item.time + " ms";

        track.appendChild(bar);
        row.append(label, track, value);
        chart.appendChild(row);
    });
}

async function runPerformance() {
    const button = $("benchmarkButton");

    button.disabled = true;
    button.textContent = "Running Test...";

    $("performanceMeta").textContent =
        "Measuring SHA-256 execution time...";

    try {
        const result = await api("/api/performance");

        const tbody = $("performanceBody");

        tbody.replaceChildren();

        result.results.forEach((item, index) => {
            const row = document.createElement("tr");

            const values = [
                index + 1,
                item.size,
                item.bytes.toLocaleString(),
                item.time,
                item.hashLength + " hex"
            ];

            values.forEach((value) => {
                const cell = document.createElement("td");

                cell.textContent = value;

                row.appendChild(cell);
            });

            tbody.appendChild(row);
        });

        $("performanceMeta").textContent =
            `Average of ${result.iterations} executions ` +
            `for each input size.`;

        displayPerformanceChart(result.results);

        notify("Performance test completed.");

    } catch (error) {
        $("performanceMeta").textContent =
            "Performance test failed.";

        notify(error.message, true);

    } finally {
        button.disabled = false;
        button.textContent = "Run Performance Test";
    }
}

// ==========================================
// POST-LAB: HASH ALGORITHM COMPARISON
// ==========================================

async function compareAlgorithms() {
    try {
        const message = $("compareInput").value;

        const result = await postJSON("/api/compare", {
            message
        });

        $("shaCompare").textContent = result.sha256;

        $("keccakCompare").textContent =
            result.keccak256;

        showStatus(
            "compareStatus",
            result.equal
                ? "Both digests are identical."
                : "Both algorithms produce 256-bit outputs, " +
                  "but the digests are different.",
            !result.equal
        );

        notify("Hash comparison completed.");

    } catch (error) {
        notify(error.message, true);
    }
}

// ==========================================
// BLOCKCHAIN DISPLAY
// ==========================================

function createBlockField(label, value) {
    const field = document.createElement("div");
    field.className = "block-field";

    const name = document.createElement("span");
    name.textContent = label;

    const content = document.createElement("strong");
    content.textContent = value;

    field.append(name, content);

    return field;
}

function createHashField(label, value) {
    const wrapper = document.createElement("div");

    const heading = document.createElement("label");
    heading.textContent = label;

    const hash = document.createElement("div");
    hash.className = "hash-value";
    hash.textContent = value;

    wrapper.append(heading, hash);

    return wrapper;
}

function renderBlockchain(chain, validation) {
    currentBlockchain = chain;

    const container = $("blockchainList");
    const select = $("tamperIndex");

    container.replaceChildren();
    select.replaceChildren();

    const placeholder = document.createElement("option");

    placeholder.value = "";

    placeholder.textContent = chain.length > 1
        ? "Select a block"
        : "No transaction blocks available";

    select.appendChild(placeholder);

    chain.forEach((block, index) => {

        // Show link between consecutive blocks.
        if (index > 0) {
            const link = document.createElement("div");

            link.className = "chain-link";

            const arrow = document.createElement("span");
            arrow.textContent = "↓";

            const text = document.createElement("div");

            text.textContent =
                "Linked using previous block hash";

            link.append(arrow, text);
            container.appendChild(link);
        }

        const card = document.createElement("article");

        card.className = "block-card";

        if (
            !validation.valid &&
            validation.blockIndex === index
        ) {
            card.classList.add("invalid-block");
        }

        const header = document.createElement("div");
        header.className = "block-header";

        const title = document.createElement("h3");

        title.textContent = index === 0
            ? "Genesis Block"
            : `Block ${block.index}`;

        const badge = document.createElement("span");
        badge.className = "block-index";

        badge.textContent = `INDEX: ${block.index}`;

        header.append(title, badge);

        const details = document.createElement("div");
        details.className = "block-details";

        details.append(
            createBlockField("Index", block.index),

            createBlockField(
                "Timestamp",
                new Date(block.timestamp).toLocaleString()
            ),

            createBlockField("Data", block.data),

            createBlockField("Sender", block.sender),

            createBlockField("Receiver", block.receiver),

            createBlockField(
                "Amount",
                "₹" + block.amount
            ),

            createBlockField("Nonce", block.nonce)
        );

        card.append(
            header,
            details,

            createHashField(
                "Previous Hash",
                block.previousHash
            ),

            createHashField(
                "Current Hash",
                block.hash
            )
        );

        container.appendChild(card);

        if (index > 0) {
            const option =
                document.createElement("option");

            option.value = index;

            option.textContent =
                `Block ${index} — ${block.data}`;

            select.appendChild(option);
        }
    });

    showStatus(
        "chainStatus",
        validation.message,
        validation.valid
    );
}

// ==========================================
// LOAD BLOCKCHAIN
// ==========================================

async function loadBlockchain() {
    try {
        const result = await api("/api/blockchain");

        renderBlockchain(
            result.blockchain,
            result.validation
        );

    } catch (error) {
        showStatus(
            "chainStatus",
            error.message,
            false
        );
    }
}

// ==========================================
// ADD BLOCK
// ==========================================

async function addBlock(event) {
    event.preventDefault();

    try {
        const data = $("blockData").value.trim();
        const sender = $("sender").value.trim();
        const receiver = $("receiver").value.trim();

        const amount = $("amount").valueAsNumber;
        const nonce = $("nonce").valueAsNumber;

        if (!data || !sender || !receiver) {
            throw new Error("Fill all required fields.");
        }

        if (!Number.isFinite(amount) || amount <= 0) {
            throw new Error("Enter a valid amount.");
        }

        if (!Number.isSafeInteger(nonce) || nonce < 0) {
            throw new Error("Enter a valid nonce.");
        }

        const result = await postJSON(
            "/api/blockchain/add",
            {
                data,
                sender,
                receiver,
                amount,
                nonce
            }
        );

        renderBlockchain(
            result.blockchain,
            result.validation
        );

        notify(result.message);

    } catch (error) {
        notify(error.message, true);
    }
}

// ==========================================
// VALIDATE BLOCKCHAIN
// ==========================================

async function validateChain() {
    try {
        const result = await api(
            "/api/blockchain/validate"
        );

        renderBlockchain(currentBlockchain, result);

        notify(result.message, !result.valid);

    } catch (error) {
        notify(error.message, true);
    }
}

// ==========================================
// TAMPER WITH BLOCK
// ==========================================

async function tamperBlock() {
    try {
        const selected = $("tamperIndex").value;

        if (!selected) {
            throw new Error("Select a transaction block.");
        }

        const index = Number(selected);
        const data = $("tamperData").value.trim();

        if (!data) {
            throw new Error("Enter modified block data.");
        }

        const result = await postJSON(
            "/api/blockchain/tamper",
            { index, data }
        );

        renderBlockchain(
            result.blockchain,
            result.validation
        );

        notify("Block tampered. Integrity check failed.", true);

    } catch (error) {
        notify(error.message, true);
    }
}

// ==========================================
// RESET BLOCKCHAIN
// ==========================================

async function resetChain() {
    const confirmed = window.confirm(
        "Reset blockchain? All transaction blocks will be removed."
    );

    if (!confirmed) {
        return;
    }

    try {
        const result = await postJSON(
            "/api/blockchain/reset"
        );

        renderBlockchain(
            result.blockchain,
            result.validation
        );

        notify(result.message);

    } catch (error) {
        notify(error.message, true);
    }
}

// ==========================================
// INITIALIZE APPLICATION
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
    $("blockForm").addEventListener(
        "submit",
        addBlock
    );

    loadBlockchain();
});