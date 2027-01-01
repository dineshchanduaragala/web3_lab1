# Experiment 01 — Implementation of SHA-256

An interactive **Web3 with Blockchain** lab application demonstrating the **SHA-256** cryptographic hash algorithm, its avalanche effect, file hashing, performance benchmarking, and a side-by-side comparison with **Keccak-256** (Ethereum).

## Tasks Covered

- **In-Lab Task 01 — SHA-256 Hash Generator:** Generate a fixed-length 256-bit (64 hexadecimal character) SHA-256 digest for any text input, with input byte count and copy-to-clipboard support.
- **In-Lab Task 02 — Avalanche Effect:** Compare two messages (with a quick one-character toggle) and visualize all 256 bits in a color-coded grid showing changed vs. unchanged bits, counts, and percentage difference.
- **In-Lab Task 03 — Text File Hashing:** Upload a `.txt` file (up to 10 MB) and compute its SHA-256 digest using in-memory `multer` handling. A sample file (`sample.txt`) is included.
- **In-Lab Task 04 — Hashing Performance:** Benchmark average SHA-256 execution time over 20 iterations across input sizes from `1 KB` to `10 MB`, rendered as a table and horizontal bar chart.
- **Post-Lab Task 01 — SHA-256 vs. Keccak-256:** Compare SHA-256 (Bitcoin) and Keccak-256 (Ethereum) outputs and key algorithm properties for the same input.

## Tech Stack

- **Runtime:** Node.js (CommonJS)
- **Backend:** Express 5, Node `crypto`, `multer`, `js-sha3`
- **Frontend:** Vanilla HTML, CSS, JavaScript

## Project Structure

```text
SHA256_Lab01/
├── public/
│   ├── index.html      # Lab UI layout
│   ├── script.js       # Client-side API calls and visualizations
│   └── style.css       # Responsive dark-theme styles
├── .gitattributes      # Line-ending normalization
├── .gitignore          # Ignored files and folders
├── package.json        # Dependencies and npm scripts
├── package-lock.json   # Locked dependency versions
├── sample.txt          # Sample text file for Task 03
├── server.js           # Express server and REST API endpoints
└── README.md
```

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher (recommended v20+)
- npm (included with Node.js)

## Setup & Run

```bash
# Install dependencies
npm install

# Start the server
npm start

# Or start in watch mode during development
npm run dev
```

Open your browser at:

```text
http://localhost:3000
```

> **Note:** On Windows PowerShell, if execution policy blocks `npm`, use `npm.cmd install` and `npm.cmd start`.

To use a custom port, set the `PORT` environment variable before starting the server:

```bash
# Linux / macOS
PORT=4000 npm start

# Windows PowerShell
$env:PORT=4000; npm.cmd start
```

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/hash` | Body: `{ "message": "hello" }` — returns SHA-256 digest and metadata. |
| `POST` | `/api/avalanche` | Body: `{ "original": "hello", "modified": "Hello" }` — returns both digests, changed/unchanged bit counts, and percentage. |
| `POST` | `/api/file-hash` | `multipart/form-data` with field `file` (`.txt`, max 10 MB) — returns file metadata and SHA-256 digest. |
| `GET` | `/api/performance` | Runs 20-iteration SHA-256 benchmarks for `1 KB`, `10 KB`, `100 KB`, `1 MB`, and `10 MB`. |
| `POST` | `/api/compare` | Body: `{ "message": "hello" }` — returns both SHA-256 and Keccak-256 digests. |

## Author

- **Dinesh Chandu** (`web3_lab1`)
- Course: Web3 with Blockchain — B.Tech CSE

## License

ISC
