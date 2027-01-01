
// ==========================================
// COMMON UTILITIES
// ==========================================

const $ = (id) => document.getElementById(id);

let toastTimer;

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

// ==========================================
// NOTIFICATION
// ==========================================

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

// ==========================================
// STATUS DISPLAY
// ==========================================

function showStatus(id, message, valid) {

    const element = $(id);

    element.textContent = message;

    element.className = valid
        ? "status valid"
        : "status invalid";
}

// ==========================================
// COPY HASH
// ==========================================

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

// CLEAR HASH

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

// HEXADECIMAL TO BINARY

function hexToBinary(hex) {

    return Array.from(hex)
        .map((character) =>
            parseInt(character, 16)
                .toString(2)
                .padStart(4, "0")
        )
        .join("");
}

// DISPLAY BIT COMPARISON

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

// COMPARE ORIGINAL AND MODIFIED HASHES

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
// TASK 3: TEXT FILE HASHING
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
// TASK 4: PERFORMANCE MEASUREMENT
// ==========================================

// DISPLAY PERFORMANCE CHART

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

// RUN PERFORMANCE TEST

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
// POST-LAB: SHA-256 VS KECCAK-256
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