const { useState, useEffect, useRef } = React;

const API_URL = "http://127.0.0.1:8000/puzzles";

// Helper to generate crossword layout
function generateCrosswordLayout(inputWords) {
    const gridSize = 30;
    const grid = Array(gridSize).fill(null).map(() => Array(gridSize).fill(null));
    const placedWords = [];

    // Helper to check if placement is valid
    const isValidPlacement = (word, row, col, isAcross) => {
        if (isAcross && col + word.length > gridSize) return false;
        if (!isAcross && row + word.length > gridSize) return false;
        if (row < 0 || col < 0) return false;

        let hasIntersection = false;
        for (let i = 0; i < word.length; i++) {
            const r = isAcross ? row : row + i;
            const c = isAcross ? col + i : col;

            if (grid[r][c] !== null) {
                if (grid[r][c] !== word[i]) return false; // Collision with different letter
                hasIntersection = true;
            } else {
                // Check adjacent cells to ensure we aren't creating unintended words
                const adjacentCells = isAcross
                    ? [[r - 1, c], [r + 1, c]]
                    : [[r, c - 1], [r, c + 1]];

                for (const [ar, ac] of adjacentCells) {
                    if (ar >= 0 && ar < gridSize && ac >= 0 && ac < gridSize && grid[ar][ac] !== null) {
                        return false; // Touching another word side-by-side
                    }
                }
            }

            // Check ends of the word to prevent running into another word
            if (i === 0) {
                const preR = isAcross ? r : r - 1;
                const preC = isAcross ? c - 1 : c;
                if (preR >= 0 && preR < gridSize && preC >= 0 && preC < gridSize && grid[preR][preC] !== null) return false;
            }
            if (i === word.length - 1) {
                const postR = isAcross ? r : r + 1;
                const postC = isAcross ? c + 1 : c;
                if (postR >= 0 && postR < gridSize && postC >= 0 && postC < gridSize && grid[postR][postC] !== null) return false;
            }
        }
        return true; // We don't strictly require hasIntersection=true for the very first word or fallback words
    };

    const placeWord = (wordObj, row, col, isAcross) => {
        const { word } = wordObj;
        for (let i = 0; i < word.length; i++) {
            const r = isAcross ? row : row + i;
            const c = isAcross ? col + i : col;
            grid[r][c] = word[i];
        }
        placedWords.push({ ...wordObj, row, col, is_across: isAcross });
    };

    // Process words
    // ALGORITMA TAHAP 1: URUTKAN KATA
    // Kata diurutkan berdasarkan panjang karakter (descending).
    // Tujuan: Kata terpanjang diletakkan pertama kali agar menjadi "tulang punggung" (backbone) puzzle 
    // sehingga mempermudah persilangan untuk kata-kata pendek yang menyusul.
    const sortedWords = [...inputWords].sort((a, b) => b.word.length - a.word.length);
    const unplacedWords = [];

    for (let w = 0; w < sortedWords.length; w++) {
        const currentWordObj = sortedWords[w];
        const word = currentWordObj.word.toUpperCase();
        let placed = false;

        if (w === 0) {
            // ALGORITMA TAHAP 2: PELETAKAN KATA PERTAMA
            // Kata pertama (terpanjang) selalu diletakkan di tengah grid secara mendatar (across).
            const startRow = Math.floor(gridSize / 2);
            const startCol = Math.floor((gridSize - word.length) / 2);
            placeWord(currentWordObj, startRow, startCol, true);
            placed = true;
        } else {
            // ALGORITMA TAHAP 3: MENCARI TITIK PERSILANGAN (INTERSECTION)
            // Coba silangkan kata baru dengan kata-kata yang sudah ada di papan.
            for (const pWord of placedWords) {
                if (placed) break;
                const pWordStr = pWord.word.toUpperCase();

                // Cari huruf yang sama antara kata baru dan kata yang sudah ada diletakkan
                for (let i = 0; i < word.length; i++) {
                    if (placed) break;
                    for (let j = 0; j < pWordStr.length; j++) {
                        if (word[i] === pWordStr[j]) {
                            // Potential intersection
                            const isAcross = !pWord.is_across;
                            const r = isAcross ? pWord.row + j : pWord.row - i;
                            const c = isAcross ? pWord.col - i : pWord.col + j;

                            if (isValidPlacement(word, r, c, isAcross)) {
                                placeWord(currentWordObj, r, c, isAcross);
                                placed = true;
                                break;
                            }
                        }
                    }
                }
            }

            // ALGORITMA TAHAP 4: FALLBACK PENEMPATAN KOSONG
            // Jika kata sama sekali tidak bisa disilangkan (tidak ada huruf yang cocok atau terhalang kata lain),
            // algoritma akan mencari letak kosong di grid untuk meletakkan kata secara mandiri.
            // Pengecekan dilakukan menggunakan hasAdjacent untuk memastikan ia ada jarak dengan kata lain.
            if (!placed) {
                for (let r = 0; r < gridSize && !placed; r++) {
                    for (let c = 0; c < gridSize && !placed; c++) {
                        // Try placing across, then down
                        if (isValidPlacement(word, r, c, true) && !hasAdjacent(grid, r, c, word.length, true, gridSize)) {
                            placeWord(currentWordObj, r, c, true);
                            placed = true;
                        } else if (isValidPlacement(word, r, c, false) && !hasAdjacent(grid, r, c, word.length, false, gridSize)) {
                            placeWord(currentWordObj, r, c, false);
                            placed = true;
                        }
                    }
                }
            }

            if (!placed) {
                unplacedWords.push(currentWordObj);
            }
        }
    }

    // ALGORITMA TAHAP 5: OPTIMASI UKURAN GRID (TRIMMING)
    // Area kosong (padding) dari array 100x100 yang tidak terpakai dipotong (dibuang).
    // Cara kerjanya adalah mencari koordinat terkecil dan terbesar dari kata-kata yang berhasil ditempatkan,
    // Kemudian posisi tiap huruf akan digeser (offset subtract) ke pojok kiri atas mendekati 0,0.
    let minRow = gridSize, maxRow = 0, minCol = gridSize, maxCol = 0;
    placedWords.forEach(pw => {
        minRow = Math.min(minRow, pw.row);
        minCol = Math.min(minCol, pw.col);
        maxRow = Math.max(maxRow, pw.is_across ? pw.row : pw.row + pw.word.length - 1);
        maxCol = Math.max(maxCol, pw.is_across ? pw.col + pw.word.length - 1 : pw.col);
    });

    // Adjust coordinates to start near 0,0
    const normalizedWords = placedWords.map((pw, i) => ({
        ...pw,
        originalIndex: i, // Ensure deterministic indexing later during play
        row: pw.row - minRow,
        col: pw.col - minCol
    }));

    return {
        layout: {
            words: normalizedWords,
            rows: maxRow - minRow + 1,
            cols: maxCol - minCol + 1
        },
        unplaced: unplacedWords
    };
}

// Helper for fallback placement isolation
function hasAdjacent(grid, r, c, len, isAcross, size) {
    for (let i = -1; i <= len; i++) {
        for (let j = -1; j <= 1; j++) {
            let rr = isAcross ? r + j : r + i;
            let cc = isAcross ? c + i : c + j;
            if (rr >= 0 && rr < size && cc >= 0 && cc < size && grid[rr][cc]) return true;
        }
    }
    return false;
}

// --- Components ---

function Header({ setHash, currentView }) {
    const isLoggedIn = localStorage.getItem('tts_token');

    const handleLogout = () => {
        localStorage.removeItem('tts_token');
        setHash('#home');
    };

    return (
        <header>
            <div className="logo cursor-pointer" onClick={() => setHash('#home')}>TTS Master</div>
            <nav>
                <button className={currentView === 'admin' || currentView === 'login' ? 'active' : ''} onClick={() => setHash(isLoggedIn ? '#admin' : '#login')}>Create</button>
                <button className={currentView === 'play_list' || currentView === 'play_game' ? 'active' : ''} onClick={() => setHash('#play')}>Play</button>
                {isLoggedIn && <button onClick={handleLogout} style={{ color: 'var(--error)' }}>Logout</button>}
            </nav>
        </header>
    );
}

function LoginView({ setHash }) {
    const [isRegister, setIsRegister] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        const endpoint = isRegister ? '/auth/register' : '/auth/login';

        try {
            const res = await fetch(API_URL.replace('/puzzles', '') + endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await res.json();

            if (res.ok) {
                if (isRegister) {
                    alert('Registration successful! Please login.');
                    setIsRegister(false);
                } else {
                    localStorage.setItem('tts_token', data.access_token);
                    // Extract author ID from token (super simple demo token)
                    const authorId = data.access_token.split(':')[0];
                    localStorage.setItem('tts_user_id', authorId);
                    setHash('#admin');
                }
            } else {
                alert(data.detail || 'Authentication failed');
            }
        } catch (err) {
            alert('Network error during authentication');
        }
        setLoading(false);
    };

    return (
        <div className="card" style={{ maxWidth: '400px', margin: '4rem auto', padding: '2rem' }}>
            <h2 style={{ textAlign: 'center', marginBottom: '2rem', color: 'var(--accent)' }}>
                {isRegister ? 'Creator Registration' : 'Creator Login'}
            </h2>
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>Username</label>
                    <input className="input-field" value={username} onChange={e => setUsername(e.target.value)} required />
                </div>
                <div className="form-group">
                    <label>Password</label>
                    <input type="password" className="input-field" value={password} onChange={e => setPassword(e.target.value)} required />
                </div>
                <button type="submit" className="btn" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
                    {loading ? 'Processing...' : (isRegister ? 'Register' : 'Login')}
                </button>
            </form>
            <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                {isRegister ? 'Already have an account? ' : "Don't have an account? "}
                <span style={{ color: 'var(--primary)', cursor: 'pointer', textDecoration: 'underline' }} onClick={() => setIsRegister(!isRegister)}>
                    {isRegister ? 'Login here' : 'Register here'}
                </span>
            </div>
        </div>
    );
}
class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        this.setState({ error, errorInfo });
        console.error("ErrorBoundary caught an error", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{ padding: '2rem', color: 'red', background: '#ffebee' }}>
                    <h2>Something went wrong.</h2>
                    <details style={{ whiteSpace: 'pre-wrap' }}>
                        {this.state.error && this.state.error.toString()}
                        <br />
                        {this.state.errorInfo.componentStack}
                    </details>
                </div>
            );
        }
        return this.props.children;
    }
}

function AdminView({ setHash }) {
    const [title, setTitle] = useState('');
    const [word, setWord] = useState('');
    const [clue, setClue] = useState('');
    const [inputWords, setInputWords] = useState([]);
    const [layout, setLayout] = useState(null);
    const [unplacedWords, setUnplacedWords] = useState([]);
    const [loading, setLoading] = useState(false);

    const [history, setHistory] = useState([]);

    useEffect(() => {
        const token = localStorage.getItem('tts_token');
        if (!token) {
            setHash('#login');
            return;
        }
        fetchHistory();
    }, []);

    const fetchHistory = () => {
        fetch(API_URL + "/")
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) {
                    setHistory(data);
                } else if (data.detail === "Not authenticated") {
                    localStorage.removeItem('tts_token');
                    setHash('#login');
                } else {
                    setHistory([]);
                }
            })
            .catch(err => console.error("Failed to load history:", err));
    };

    const handleAddWord = (e) => {
        e.preventDefault();
        if (!word || !clue) return alert("Word and Clue are required!");
        if (inputWords.length >= 15) return alert("Maximum limit is 15 words.");

        setInputWords([...inputWords, { word: word.trim().toUpperCase(), clue }]);
        setWord(''); setClue('');
    };

    const generatePreview = () => {
        if (inputWords.length < 5) {
            alert("Please add at least 5 words to generate a crossword.");
            return;
        }
        const result = generateCrosswordLayout(inputWords);
        setLayout(result.layout);
        setUnplacedWords(result.unplaced);

        if (result.unplaced.length > 0) {
            alert(`Warning: ${result.unplaced.length} words could not be placed due to severe lack of intersections or grid boundary limits.`);
        }
    };

    const calculateDifficulty = (layoutWords) => {
        const count = layoutWords.length;
        if (count < 8) return "Easy";
        if (count < 14) return "Medium";
        return "Hard";
    };

    const handleSave = async () => {
        if (!title) return alert("Please add a title.");
        if (!layout || layout.words.length === 0) return alert("Please generate the grid first.");

        setLoading(true);
        const diff = calculateDifficulty(layout.words);
        const payload = {
            title,
            created_at: new Date().toISOString().split('T')[0],
            difficulty: diff,
            author_id: parseInt(localStorage.getItem('tts_user_id') || "0"),
            words: layout.words.map(w => ({
                word: w.word,
                clue: w.clue,
                row: w.row,
                col: w.col,
                is_across: w.is_across
            }))
        };

        try {
            const res = await fetch(API_URL + "/", {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                alert("Puzzle saved successfully!");
                setTitle(''); setInputWords([]); setLayout(null);
                fetchHistory(); // Refresh history
            } else {
                alert("Error saving puzzle.");
            }
        } catch (err) {
            console.error(err);
            alert("Network error.");
        }
        setLoading(false);
    };

    return (
        <div className="admin-layout">
            <div className="card">
                <h2 style={{ marginBottom: '1.5rem', color: 'var(--accent)' }}>Create Puzzle</h2>

                <div className="form-group">
                    <label>Puzzle Title</label>
                    <input className="input-field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Science Mix" />
                </div>

                <form onSubmit={handleAddWord} style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                    <div className="form-group">
                        <label>Word (Answer)</label>
                        <input className="input-field" value={word} onChange={(e) => setWord(e.target.value)} placeholder="e.g. ATOM" />
                    </div>
                    <div className="form-group">
                        <label>Clue</label>
                        <input className="input-field" value={clue} onChange={(e) => setClue(e.target.value)} placeholder="e.g. Basic unit of matter" />
                    </div>
                    <button type="submit" className="btn btn-secondary" style={{ width: '100%' }}>Add Word</button>
                </form>

                <div className="word-list">
                    <h4 style={{ marginBottom: '0.5rem' }}>Words ({inputWords.length})</h4>
                    {inputWords.map((w, i) => (
                        <div key={i} className="word-item">
                            <strong>{w.word}</strong>: <span>{w.clue.length > 20 ? w.clue.substring(0, 20) + '...' : w.clue}</span>
                        </div>
                    ))}
                </div>

                <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                    <button className="btn" onClick={generatePreview} style={{ flex: 1 }}>Generate TTS</button>
                    <button className="btn btn-secondary" disabled={loading} style={{ flex: 1 }} onClick={handleSave}>
                        {loading ? 'Publishing...' : 'Publish'}
                    </button>
                </div>
            </div>

            <div className="card">
                <h2 style={{ marginBottom: '1.5rem' }}>Live Preview</h2>
                {layout ? (
                    <CrosswordRenderer layout={layout} mode="preview" />
                ) : (
                    <div style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '4rem' }}>
                        Add words and click Generate TTS to see the crossword layout here.
                    </div>
                )}
            </div>

            <div className="card" style={{ gridColumn: '1 / -1', marginTop: '1rem' }}>
                <h2 style={{ marginBottom: '1.5rem' }}>Puzzle History</h2>
                {!Array.isArray(history) || history.length === 0 ? (
                    <div style={{ color: 'var(--text-muted)' }}>No puzzles created yet.</div>
                ) : (
                    <div className="puzzle-list">
                        {history.map(p => (
                            <div key={p.id} className="puzzle-card">
                                <h3>{p.title}</h3>
                                <div className="date">Created: {p.created_at}</div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function PlayListView({ setHash }) {
    const [puzzles, setPuzzles] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(API_URL + "/")
            .then(res => res.json())
            .then(data => { setPuzzles(data); setLoading(false); })
            .catch(err => { console.error(err); setLoading(false); });
    }, []);

    const play = (id) => {
        setHash(`#play/${id}`);
    };

    if (loading) return <div style={{ textAlign: 'center' }}>Loading puzzles...</div>;

    return (
        <div>
            <h2 style={{ marginBottom: '2rem' }}>Choose a Puzzle</h2>
            {puzzles.length === 0 ? (
                <div style={{ color: 'var(--text-muted)' }}>No puzzles found. Go to Create to make one!</div>
            ) : (
                <div className="puzzle-list">
                    {puzzles.map(p => (
                        <div key={p.id} className="puzzle-card" onClick={() => play(p.id)}>
                            <h3>{p.title}</h3>
                            <div className="date">Created: {p.created_at}</div>
                            <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>Play Now &rarr;</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function PlayGameView({ gameId, setHash }) {
    const [puzzle, setPuzzle] = useState(null);
    const [layout, setLayout] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeClue, setActiveClue] = useState(null);
    const [leaderboard, setLeaderboard] = useState(null);

    useEffect(() => {
        fetch(API_URL + "/" + gameId)
            .then(res => res.json())
            .then(data => {
                setPuzzle(data);
                // Reconstruct layout dimensions for renderer
                let maxR = 0, maxC = 0;
                data.words.forEach(w => {
                    maxR = Math.max(maxR, w.is_across ? w.row : w.row + w.word.length - 1);
                    maxC = Math.max(maxC, w.is_across ? w.col + w.word.length - 1 : w.col);
                });
                // Assign index for easier clue identification
                const indexedWords = data.words.map((w, i) => ({ ...w, originalIndex: i }));
                setLayout({ words: indexedWords, rows: maxR + 1, cols: maxC + 1 });
                setLoading(false);
            })
            .catch(err => { console.error(err); setLoading(false); });
    }, [gameId]);

    const handleClueClick = (word) => {
        setActiveClue(word.originalIndex);
    };

    const handlePuzzleComplete = async (timeSeconds) => {
        const playerName = prompt(`🎉 Congratulations! You finished in ${timeSeconds} seconds!\nEnter your name for the leaderboard:`, "Anonymous");
        if (playerName) {
            await submitScore(playerName, timeSeconds);
        } else {
            // Fetch anyway to show
            fetchLeaderboard();
        }
    };

    const submitScore = async (playerName, timeSeconds) => {
        try {
            await fetch(API_URL + `/${gameId}/scores`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ player_name: playerName, time_seconds: timeSeconds })
            });
            fetchLeaderboard();
        } catch (err) {
            console.error(err);
        }
    };

    const fetchLeaderboard = async () => {
        try {
            const res = await fetch(API_URL + `/${gameId}/scores?limit=5`);
            const data = await res.json();
            setLeaderboard(data);
        } catch (err) {
            console.error(err);
        }
    };

    if (loading) return <div>Loading grid...</div>;
    if (!puzzle) return <div>Error loading puzzle.</div>;

    const acrossWords = layout.words.filter(w => w.is_across);
    const downWords = layout.words.filter(w => !w.is_across);

    const copyShareLink = () => {
        const url = window.location.href;
        navigator.clipboard.writeText(url).then(() => {
            alert("Share link copied to clipboard!");
        });
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <h2>{puzzle.title}</h2>
                    <button className="btn" style={{ padding: '0.4rem 0.8rem', fontSize: '0.9rem' }} onClick={copyShareLink}>Share 🔗</button>
                    <span className={`diff-badge diff-${puzzle.difficulty?.toLowerCase() || 'medium'}`}>{puzzle.difficulty || 'Medium'}</span>
                </div>
                <button className="btn btn-secondary" onClick={() => setHash('#play')}>&larr; Back</button>
            </div>
            <div className="play-layout">
                <div className="card" style={{ padding: '1rem' }}>
                    <CrosswordRenderer
                        layout={layout}
                        mode="play"
                        activeExternalClue={activeClue}
                        setActiveExternalClue={setActiveClue}
                        onComplete={handlePuzzleComplete}
                    />
                </div>
                {leaderboard ? (
                    <div className="card clues-container" style={{ overflowY: 'auto', maxHeight: '70vh' }}>
                        <h3 style={{ color: 'var(--accent)', marginBottom: '1rem', textAlign: 'center' }}>🏆 Top 5 Leaderboard</h3>
                        {leaderboard.length === 0 ? (
                            <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No scores yet.</p>
                        ) : (
                            <ol style={{ paddingLeft: '1.5rem', margin: 0 }}>
                                {leaderboard.map((sc, i) => (
                                    <li key={i} style={{ marginBottom: '0.8rem', fontSize: '1.1rem' }}>
                                        <strong>{sc.player_name}</strong> - <span style={{ color: 'var(--primary)' }}>{sc.time_seconds}s</span>
                                    </li>
                                ))}
                            </ol>
                        )}
                        <button className="btn" style={{ width: '100%', marginTop: '2rem' }} onClick={() => setHash('#play')}>
                            Play More Puzzles
                        </button>
                    </div>
                ) : (
                    <div className="card clues-container" style={{ overflowY: 'auto', maxHeight: '70vh' }}>
                        <h3>Across</h3>
                        {acrossWords.map((w, i) => (
                            <div key={'a' + i}
                                className={`clue-item ${activeClue === w.originalIndex ? 'active' : ''}`}
                                onClick={() => handleClueClick(w)}>
                                <strong>{w.originalIndex + 1}.</strong> {w.clue}
                            </div>
                        ))}
                        <h3 style={{ marginTop: '1.5rem' }}>Down</h3>
                        {downWords.map((w, i) => (
                            <div key={'d' + i}
                                className={`clue-item ${activeClue === w.originalIndex ? 'active' : ''}`}
                                onClick={() => handleClueClick(w)}>
                                <strong>{w.originalIndex + 1}.</strong> {w.clue}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

// Shared Renderer
function CrosswordRenderer({ layout, mode, activeExternalClue, setActiveExternalClue, onComplete }) {
    const { rows, cols, words } = layout;

    // Create mapping of cell to its data
    const gridData = Array(rows).fill(null).map(() => Array(cols).fill(null));
    const [userAnswers, setUserAnswers] = useState({});
    const [activeCell, setActiveCell] = useState(null);
    const [direction, setDirection] = useState('across'); // 'across' or 'down'
    const [elapsedTime, setElapsedTime] = useState(0);
    const [isFinished, setIsFinished] = useState(false);

    // Timer logic
    useEffect(() => {
        if (mode !== 'play' || isFinished) return;
        const timer = setInterval(() => {
            setElapsedTime(prev => prev + 1);
        }, 1000);
        return () => clearInterval(timer);
    }, [mode, isFinished]);

    const handleHint = () => {
        if (mode !== 'play' || isFinished) return;

        // Find all empty or incorrect cells
        const emptyCells = [];
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (gridData[r][c]) {
                    const ans = userAnswers[`${r}-${c}`];
                    if (!ans || ans !== gridData[r][c].letter) {
                        emptyCells.push({ r, c, letter: gridData[r][c].letter });
                    }
                }
            }
        }

        if (emptyCells.length > 0) {
            // Pick a random cell
            const rand = Math.floor(Math.random() * emptyCells.length);
            const target = emptyCells[rand];

            setUserAnswers(prev => ({ ...prev, [`${target.r}-${target.c}`]: target.letter }));

            // Penalty of 30 seconds
            setElapsedTime(prev => prev + 30);
        }
    };

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    // Populate gridData
    words.forEach((w) => {
        const wIdx = w.originalIndex !== undefined ? w.originalIndex : words.indexOf(w);
        for (let i = 0; i < w.word.length; i++) {
            const r = w.is_across ? w.row : w.row + i;
            const c = w.is_across ? w.col + i : w.col;
            if (!gridData[r][c]) {
                gridData[r][c] = { letter: w.word[i], number: i === 0 ? wIdx + 1 : null, words: [wIdx], is_across: [w.is_across] };
            } else {
                if (i === 0) gridData[r][c].number = wIdx + 1;
                gridData[r][c].words.push(wIdx);
                gridData[r][c].is_across.push(w.is_across);
            }
        }
    });

    // Check completion
    useEffect(() => {
        if (mode !== 'play') return;
        let isComplete = true;
        let hasEmpty = false;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (gridData[r][c]) {
                    const ans = userAnswers[`${r}-${c}`];
                    if (!ans) {
                        hasEmpty = true;
                        isComplete = false;
                    } else if (ans !== gridData[r][c].letter) {
                        isComplete = false;
                    }
                }
            }
        }

        if (isComplete && !hasEmpty && !isFinished) {
            setIsFinished(true);
            setTimeout(() => {
                if (onComplete) onComplete(elapsedTime);
            }, 100);
        }
    }, [userAnswers, gridData, mode, rows, cols, isFinished, elapsedTime, onComplete]);

    // Handle incoming clue click from parent
    useEffect(() => {
        if (mode === 'play' && activeExternalClue !== null) {
            const w = words.find(w => w.originalIndex === activeExternalClue);
            if (w) {
                setActiveCell(`${w.row}-${w.col}`);
                setDirection(w.is_across ? 'across' : 'down');
            }
        }
    }, [activeExternalClue]);

    const moveCell = (r, c, dRow, dCol) => {
        let nr = r + dRow;
        let nc = c + dCol;
        while (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
            if (gridData[nr][nc]) {
                setActiveCell(`${nr}-${nc}`);
                return;
            }
            nr += dRow;
            nc += dCol;
        }
    };

    const handleKeyDown = (e, r, c) => {
        if (mode !== 'play') return;

        if (e.key === 'ArrowRight') moveCell(r, c, 0, 1);
        else if (e.key === 'ArrowLeft') moveCell(r, c, 0, -1);
        else if (e.key === 'ArrowDown') moveCell(r, c, 1, 0);
        else if (e.key === 'ArrowUp') moveCell(r, c, -1, 0);
        else if (e.key === 'Backspace') {
            if (!userAnswers[`${r}-${c}`]) {
                const dRow = direction === 'down' ? -1 : 0;
                const dCol = direction === 'across' ? -1 : 0;
                moveCell(r, c, dRow, dCol);
            } else {
                setUserAnswers(prev => ({ ...prev, [`${r}-${c}`]: '' }));
            }
        }
    };

    const handleInput = (r, c, val) => {
        if (mode !== 'play') return;
        const letter = val.slice(-1).toUpperCase(); // get last typed char
        setUserAnswers(prev => ({ ...prev, [`${r}-${c}`]: letter }));

        // Auto advance
        if (letter) {
            const dRow = direction === 'down' ? 1 : 0;
            const dCol = direction === 'across' ? 1 : 0;
            moveCell(r, c, dRow, dCol);
        }
    };

    const handleCellClick = (r, c) => {
        if (activeCell === `${r}-${c}`) {
            // Toggle direction if clicking same cell
            const cell = gridData[r][c];
            if (cell.words.length > 1) {
                setDirection(direction === 'across' ? 'down' : 'across');

                // Update active external clue
                if (setActiveExternalClue) {
                    const newDirAcross = direction !== 'across'; // since we are toggling
                    const wIdx = cell.words.find((wordIdx, i) => cell.is_across[i] === newDirAcross);
                    if (wIdx !== undefined) setActiveExternalClue(wIdx);
                }
            }
        } else {
            setActiveCell(`${r}-${c}`);

            // Auto match direction and clue
            const cell = gridData[r][c];
            if (cell && setActiveExternalClue) {
                // Try to keep current direction if valid
                const hasAcross = cell.is_across.includes(true);
                const hasDown = cell.is_across.includes(false);

                let newDir = direction;
                if (direction === 'across' && !hasAcross) newDir = 'down';
                if (direction === 'down' && !hasDown) newDir = 'across';

                setDirection(newDir);

                const wIdx = cell.words.find((wordIdx, i) => cell.is_across[i] === (newDir === 'across'));
                if (wIdx !== undefined) setActiveExternalClue(wIdx);
            }
        }
    };

    const isCorrect = (r, c) => {
        if (mode !== 'play') return true;
        const ans = userAnswers[`${r}-${c}`];
        if (!ans) return null;
        return ans === gridData[r][c]?.letter;
    };

    const isCellInActiveWord = (r, c) => {
        if (!activeCell || !gridData[r][c]) return false;

        const [activeR, activeC] = activeCell.split('-').map(Number);
        const activeCellData = gridData[activeR][activeC];
        if (!activeCellData) return false;

        // Find which word is currently active
        const activeWordIdx = activeCellData.words.find((wIdx, i) => activeCellData.is_across[i] === (direction === 'across'));

        if (activeWordIdx === undefined) return false;
        return gridData[r][c].words.includes(activeWordIdx);
    };

    // Use effect to focus input when cell becomes active
    useEffect(() => {
        if (activeCell) {
            const el = document.getElementById(`cell-${activeCell}`);
            if (el) el.focus();
        }
    }, [activeCell]);

    return (
        <div className="crossword-container">
            <div style={{ display: 'inline-block' }}>
                {gridData.map((row, rIdx) => (
                    <div key={rIdx} className="crossword-row">
                        {row.map((cellObj, cIdx) => {
                            if (!cellObj) return <div key={cIdx} className="crossword-cell empty" />;

                            const correctState = isCorrect(rIdx, cIdx);
                            let textClass = "";
                            if (correctState === true) textClass = "cell-correct";
                            else if (correctState === false) textClass = "cell-wrong";

                            const isActive = activeCell === `${rIdx}-${cIdx}`;
                            const isWordHighlight = isCellInActiveWord(rIdx, cIdx);

                            return (
                                <div key={cIdx}
                                    className={`crossword-cell ${isActive ? 'selected' : (isWordHighlight ? 'highlighted' : '')}`}
                                    onClick={() => handleCellClick(rIdx, cIdx)}>
                                    {cellObj.number && <span className="cell-number">{cellObj.number}</span>}

                                    {mode === 'preview' ? (
                                        <span>{cellObj.letter}</span>
                                    ) : (
                                        <input
                                            id={`cell-${rIdx}-${cIdx}`}
                                            className={`cell-input ${textClass}`}
                                            style={{ backgroundColor: isActive ? '#ffeb3b' : (isWordHighlight ? '#fff9c4' : 'transparent') }}
                                            value={userAnswers[`${rIdx}-${cIdx}`] || ""}
                                            onChange={(e) => handleInput(rIdx, cIdx, e.target.value)}
                                            onKeyDown={(e) => handleKeyDown(e, rIdx, cIdx)}
                                            onClick={(e) => { e.stopPropagation(); handleCellClick(rIdx, cIdx); }}
                                            maxLength={2}
                                            autoComplete="off"
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>

            {mode === 'play' && (
                <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold', fontFamily: 'monospace' }}>
                        Time: {formatTime(elapsedTime)}
                    </div>
                    <button className="btn btn-secondary" onClick={handleHint} disabled={isFinished}>
                        Use Hint (+30s)
                    </button>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', visibility: 'hidden' }}>
                        Navigation hints
                    </div>
                </div>
            )}
        </div>
    );
}

function HomeView({ setHash }) {
    return (
        <div style={{ textAlign: 'center', marginTop: '5rem' }}>
            <h1 style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>Crossword <span style={{ color: 'var(--accent)' }}>Master</span></h1>
            <p style={{ fontSize: '1.2rem', color: 'var(--text-muted)', marginBottom: '3rem', maxWidth: '600px', margin: '0 auto 3rem auto' }}>
                The easiest way to create, share, and solve complex crosswords instantly. Built with Python and React.
            </p>
            <div style={{ display: 'flex', gap: '1.5rem', justifyContent: 'center' }}>
                <button className="btn" style={{ padding: '1rem 2rem', fontSize: '1.1rem' }} onClick={() => setHash('#admin')}>
                    Create Puzzle
                </button>
                <button className="btn btn-secondary" style={{ padding: '1rem 2rem', fontSize: '1.1rem' }} onClick={() => setHash('#play')}>
                    Play Puzzles
                </button>
            </div>
        </div>
    );
}

function App() {
    const [currentHash, setCurrentHash] = useState(window.location.hash);

    useEffect(() => {
        const handleHashChange = () => setCurrentHash(window.location.hash);
        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, []);

    const setHash = (hash) => {
        window.location.hash = hash;
    };

    // Router logic based on Hash
    let view = 'home';
    let gameId = null;

    if (currentHash === '#admin') view = 'admin';
    else if (currentHash === '#login') view = 'login';
    else if (currentHash === '#play') view = 'play_list';
    else if (currentHash.startsWith('#play/')) {
        view = 'play_game';
        gameId = currentHash.split('/')[1];
    }

    return (
        <div className="app-container">
            {view !== 'home' && <Header setHash={setHash} currentView={view} />}

            <main>
                {view === 'home' && <HomeView setHash={setHash} />}
                {view === 'login' && <LoginView setHash={setHash} />}
                {view === 'admin' && <ErrorBoundary><AdminView setHash={setHash} /></ErrorBoundary>}
                {view === 'play_list' && <PlayListView setHash={setHash} />}
                {view === 'play_game' && <PlayGameView gameId={gameId} setHash={setHash} />}
            </main>
        </div>
    );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
