
// ==========================================
// IMPORT REQUIRED MODULES
// ==========================================

const express = require("express");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const { keccak256 } = require("js-sha3");

// ==========================================
// SERVER CONFIGURATION
// ==========================================

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));

app.use(express.static(
    path.join(__dirname, "public")
));

// ==========================================
// FILE UPLOAD CONFIGURATION
// ==========================================

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024
    }
});

// ==========================================
// SHA-256 HASH FUNCTION
// ==========================================

function sha256(data) {

    return crypto
        .createHash("sha256")
        .update(data)
        .digest("hex");
}

// ==========================================
// TASK 1: SHA-256 TEXT HASHING
// ==========================================

app.post("/api/hash", (req, res) => {

    const { message } = req.body || {};

    if (typeof message !== "string") {

        return res.status(400).json({
            error: "Enter a valid message."
        });
    }

    res.json({
        message,
        hash: sha256(message),
        inputBytes: Buffer.byteLength(message),
        bits: 256,
        bytes: 32,
        hexLength: 64
    });
});

// ==========================================
// TASK 2: AVALANCHE EFFECT
// ==========================================

app.post("/api/avalanche", (req, res) => {

    const { original, modified } = req.body || {};

    if (
        typeof original !== "string" ||
        typeof modified !== "string"
    ) {

        return res.status(400).json({
            error: "Enter both messages."
        });
    }

    const originalHash = sha256(original);
    const modifiedHash = sha256(modified);

    let changedBits = 0;

    // Compare both digests using bitwise XOR

    for (let i = 0; i < 64; i++) {

        let xor =
            parseInt(originalHash[i], 16) ^
            parseInt(modifiedHash[i], 16);

        while (xor > 0) {

            changedBits += xor & 1;

            xor >>= 1;
        }
    }

    res.json({
        original,
        modified,
        originalHash,
        modifiedHash,
        changedBits,
        unchangedBits: 256 - changedBits,
        percentage: (
            (changedBits / 256) * 100
        ).toFixed(2),
        equal: originalHash === modifiedHash
    });
});

// ==========================================
// TASK 3: TEXT FILE HASHING
// ==========================================

app.post(
    "/api/file-hash",
    upload.single("file"),

    (req, res) => {

        if (!req.file) {

            return res.status(400).json({
                error: "Please select a text file."
            });
        }

        if (
            path.extname(req.file.originalname)
                .toLowerCase() !== ".txt"
        ) {

            return res.status(400).json({
                error: "Only .txt files are allowed."
            });
        }

        res.json({
            fileName: req.file.originalname,
            fileSize: req.file.size,
            hash: sha256(req.file.buffer),
            bits: 256
        });
    }
);

// ==========================================
// TASK 4: PERFORMANCE MEASUREMENT
// ==========================================

app.get("/api/performance", (req, res) => {

    const sizes = [
        { label: "1 KB", bytes: 1024 },
        { label: "10 KB", bytes: 10240 },
        { label: "100 KB", bytes: 102400 },
        { label: "1 MB", bytes: 1048576 },
        { label: "10 MB", bytes: 10485760 }
    ];

    const iterations = 20;

    const results = sizes.map((size) => {

        // Generate input data of specified size

        const data = Buffer.alloc(size.bytes, "a");

        // Warm-up execution

        sha256(data);

        let totalTime = 0;
        let hash = "";

        // Measure average execution time

        for (let i = 0; i < iterations; i++) {

            const start = process.hrtime.bigint();

            hash = sha256(data);

            const end = process.hrtime.bigint();

            totalTime += Number(end - start) / 1e6;
        }

        return {
            size: size.label,
            bytes: size.bytes,
            time: (totalTime / iterations).toFixed(4),
            hashLength: hash.length
        };
    });

    res.json({
        iterations,
        results
    });
});

// ==========================================
// POST-LAB: SHA-256 VS KECCAK-256
// ==========================================

app.post("/api/compare", (req, res) => {

    const { message } = req.body || {};

    if (typeof message !== "string") {

        return res.status(400).json({
            error: "Enter a valid message."
        });
    }

    const shaHash = sha256(message);

    const keccakHash = keccak256(message);

    res.json({
        message,
        sha256: shaHash,
        keccak256: keccakHash,
        equal: shaHash === keccakHash,
        bits: 256
    });
});

// ==========================================
// UNKNOWN API ROUTE
// ==========================================

app.use("/api", (req, res) => {

    res.status(404).json({
        error: "API endpoint not found."
    });
});

// ==========================================
// ERROR HANDLING
// ==========================================

app.use((err, req, res, next) => {

    if (err instanceof multer.MulterError) {

        return res.status(400).json({
            error: err.code === "LIMIT_FILE_SIZE"
                ? "File must not exceed 10 MB."
                : err.message
        });
    }

    if (err.status === 400 || err.status === 413) {

        return res.status(err.status).json({
            error: "Invalid or oversized request."
        });
    }

    console.error(err);

    res.status(500).json({
        error: "Internal server error."
    });
});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, "127.0.0.1", () => {

    console.log("--------------------------------");
    console.log("WEB3 WITH BLOCKCHAIN");
    console.log("Experiment 01: SHA-256");
    console.log(`http://localhost:${PORT}`);
    console.log("--------------------------------");
});