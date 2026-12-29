
const express = require("express");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const { keccak256 } = require("js-sha3");

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }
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
    const { message } = req.body;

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
    const { original, modified } = req.body;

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
// TASK 3: FILE HASHING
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
        const data = Buffer.alloc(size.bytes, "a");

        // Warm-up execution
        sha256(data);

        let totalTime = 0;
        let hash = "";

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
    const { message } = req.body;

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
// BLOCKCHAIN IMPLEMENTATION
// ==========================================

class Block {
    constructor(
        index,
        data,
        sender,
        receiver,
        amount,
        nonce,
        previousHash
    ) {
        this.index = index;
        this.timestamp = new Date().toISOString();
        this.data = data;
        this.sender = sender;
        this.receiver = receiver;
        this.amount = amount;
        this.nonce = nonce;
        this.previousHash = previousHash;
        this.hash = calculateHash(this);
    }
}

function calculateHash(block) {
    return sha256(JSON.stringify([
        block.index,
        block.timestamp,
        block.data,
        block.sender,
        block.receiver,
        block.amount,
        block.nonce,
        block.previousHash
    ]));
}

function createGenesisBlock() {
    return new Block(
        0,
        "Genesis Block",
        "System",
        "System",
        0,
        0,
        "0".repeat(64)
    );
}

let blockchain = [createGenesisBlock()];

// ==========================================
// MANDATORY FIELD VALIDATION
// ==========================================

function validateFields(block) {
    const requiredFields = [
        "index",
        "timestamp",
        "data",
        "sender",
        "receiver",
        "amount",
        "nonce",
        "previousHash",
        "hash"
    ];

    for (const field of requiredFields) {
        if (
            block[field] === undefined ||
            block[field] === null ||
            block[field] === ""
        ) {
            return `Missing field: ${field}`;
        }
    }

    if (
        !Number.isInteger(block.index) ||
        block.index < 0
    ) {
        return "Invalid block index.";
    }

    if (
        typeof block.timestamp !== "string" ||
        Number.isNaN(Date.parse(block.timestamp))
    ) {
        return "Invalid timestamp.";
    }

    for (const field of ["data", "sender", "receiver"]) {
        if (
            typeof block[field] !== "string" ||
            !block[field].trim()
        ) {
            return `Invalid field: ${field}`;
        }
    }

    if (
        !Number.isFinite(block.amount) ||
        block.amount < 0 ||
        (block.index > 0 && block.amount === 0)
    ) {
        return "Invalid transaction amount.";
    }

    if (
        !Number.isSafeInteger(block.nonce) ||
        block.nonce < 0
    ) {
        return "Invalid nonce.";
    }

    const hashPattern = /^[a-f0-9]{64}$/;

    if (!hashPattern.test(block.hash)) {
        return "Invalid current hash format.";
    }

    if (!hashPattern.test(block.previousHash)) {
        return "Invalid previous hash format.";
    }

    return null;
}

// ==========================================
// COMPLETE BLOCKCHAIN VALIDATION
// ==========================================

function validateBlockchain(chain = blockchain) {
    if (chain.length === 0) {
        return {
            valid: false,
            message: "Blockchain is empty."
        };
    }

    for (let i = 0; i < chain.length; i++) {
        const current = chain[i];

        const fieldError = validateFields(current);

        if (fieldError) {
            return {
                valid: false,
                blockIndex: i,
                message: `Block ${i}: ${fieldError}`
            };
        }

        if (current.index !== i) {
            return {
                valid: false,
                blockIndex: i,
                message: `Block ${i}: Incorrect index.`
            };
        }

        if (current.hash !== calculateHash(current)) {
            return {
                valid: false,
                blockIndex: i,
                message: `Block ${i}: Hash mismatch. Tampering detected.`
            };
        }

        if (i === 0) {
            if (
                current.previousHash !== "0".repeat(64)
            ) {
                return {
                    valid: false,
                    blockIndex: i,
                    message: "Invalid Genesis Block."
                };
            }
        } else {
            const previous = chain[i - 1];

            if (current.previousHash !== previous.hash) {
                return {
                    valid: false,
                    blockIndex: i,
                    message: `Block ${i}: Previous hash mismatch.`
                };
            }
        }
    }

    return {
        valid: true,
        message: "Blockchain is VALID. All blocks are correctly linked."
    };
}

// ==========================================
// GET BLOCKCHAIN
// ==========================================

app.get("/api/blockchain", (req, res) => {
    res.json({
        blockchain,
        validation: validateBlockchain()
    });
});

// ==========================================
// ADD NEW BLOCK
// ==========================================

app.post("/api/blockchain/add", (req, res) => {
    const { data, sender, receiver, amount, nonce } =
        req.body;

    if (
        typeof data !== "string" ||
        typeof sender !== "string" ||
        typeof receiver !== "string" ||
        !data.trim() ||
        !sender.trim() ||
        !receiver.trim()
    ) {
        return res.status(400).json({
            error: "All transaction fields are required."
        });
    }

    if (
        typeof amount !== "number" ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        return res.status(400).json({
            error: "Amount must be a positive number."
        });
    }

    if (
        !Number.isSafeInteger(nonce) ||
        nonce < 0
    ) {
        return res.status(400).json({
            error: "Nonce must be a non-negative integer."
        });
    }

    const existingValidation = validateBlockchain();

    if (!existingValidation.valid) {
        return res.status(400).json({
            error: "Cannot add blocks to an invalid blockchain."
        });
    }

    const previousBlock =
        blockchain[blockchain.length - 1];

    const newBlock = new Block(
        blockchain.length,
        data.trim(),
        sender.trim(),
        receiver.trim(),
        amount,
        nonce,
        previousBlock.hash
    );

    const candidateChain = [
        ...blockchain,
        newBlock
    ];

    const validation =
        validateBlockchain(candidateChain);

    if (!validation.valid) {
        return res.status(400).json({
            error: validation.message
        });
    }

    blockchain.push(newBlock);

    res.status(201).json({
        message: "Block added successfully.",
        blockchain,
        validation
    });
});

// ==========================================
// VALIDATE BLOCKCHAIN
// ==========================================

app.get("/api/blockchain/validate", (req, res) => {
    res.json(validateBlockchain());
});

// ==========================================
// TAMPER WITH A BLOCK
// ==========================================

app.post("/api/blockchain/tamper", (req, res) => {
    const { index, data } = req.body;

    if (
        !Number.isInteger(index) ||
        index <= 0 ||
        index >= blockchain.length
    ) {
        return res.status(400).json({
            error: "Select a valid non-genesis block."
        });
    }

    if (
        typeof data !== "string" ||
        !data.trim()
    ) {
        return res.status(400).json({
            error: "Enter modified block data."
        });
    }

    if (data === blockchain[index].data) {
        return res.status(400).json({
            error: "Modified data must be different."
        });
    }

    // Change data without updating the stored hash.
    blockchain[index].data = data;

    res.json({
        message: "Block data modified.",
        blockchain,
        validation: validateBlockchain()
    });
});

// ==========================================
// RESET BLOCKCHAIN
// ==========================================

app.post("/api/blockchain/reset", (req, res) => {
    blockchain = [createGenesisBlock()];

    res.json({
        message: "Blockchain reset successfully.",
        blockchain,
        validation: validateBlockchain()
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
    console.log("SHA-256 Lab 01");
    console.log(`http://localhost:${PORT}`);
    console.log("--------------------------------");
});