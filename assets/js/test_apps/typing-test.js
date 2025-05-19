class TypingTest {
    constructor(title, config = {}) {
        this.title = title
        this.config = {
            timer: config.timer ?? 60,
            minimum_wpm: config.minimum_wpm ?? 0
        }
        this.answer = undefined;
        this.handler = undefined;
    }

    render(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            throw new Error(`Container with id ${containerId} not found`);
        }

        // Create main test container
        this.testContainer = document.createElement("div");
        this.testContainer.id = "test-container";
        this.testContainer.innerHTML = `
            <h1>Typing Speed Test</h1>
            <p>Type the words below as fast as you can in 1 minute.</p>
            <div id="word-display"></div>
            <input type="text" id="input-box" autofocus placeholder="Start typing..." autocomplete="off">
            <p id="timer">Time: 60s</p>
            <p id="word-counter">Words Completed: 0</p>
            <p id="char-counter">Characters Typed: 0</p>
            <p id="result"></p>
            <div class="button-container">
                <button id="restart-button">Restart</button>
                <button id="next-button" style="display: none;">Next</button>
            </div>
        `;

        // Clear and append to main container
        this.container.innerHTML = '';
        this.container.appendChild(this.testContainer);

        this.addStyles();

        const self = this;
        let words = [];
        let currentIndex = 0;
        let correctWords = 0;
        let correctChars = 0;
        let timer = this.config.timer;
        let timerInterval;
        let testStarted = false;

        const wordDisplay = document.getElementById("word-display");
        const inputBox = document.getElementById("input-box");
        const timerDisplay = document.getElementById("timer");
        const wordCounter = document.getElementById("word-counter");
        const charCounter = document.getElementById("char-counter");
        const resultDisplay = document.getElementById("result");
        const restartButton = document.getElementById("restart-button");
        const nextButton = document.getElementById("next-button");

        function startTest() {
            if (!testStarted) {
                testStarted = true;
                timerInterval = setInterval(() => {
                    timer--;
                    timerDisplay.textContent = `Time: ${timer}s`;
                    if (timer === 0) {
                        endTest();
                    }
                }, 1000);
            }
        }

        function generateWords() {
            const wordPool = [
                "the", "be", "to", "of", "and", "in", "that", "have", "it", "for",
                "not", "on", "with", "he", "as", "you", "do", "at", "this", "but",
                "his", "by", "from", "they", "we", "say", "her", "she", "or", "an",
                "hello", "world", "javascript", "developer", "speed", "test", "typing", 
                "keyboard", "challenge", "coding", "function", "variable", "script",
                "the", "be", "to", "of", "and", "in", "that", "have", "it", "for",
              
                "not", "on", "with", "he", "as", "you", "do", "at", "this", "but",
                "his", "by", "from", "they", "we", "say", "her", "she", "or", "an",
                "will", "my", "one", "all", "would", "there", "their", "what", "so",
                "up", "out", "if", "about", "who", "get", "which", "go", "me", "when",
                "make", "can", "like", "time", "no", "just", "him", "know", "take",
                "people", "into", "year", "your", "good", "some", "could", "them",
                "see", "other", "than", "then", "now", "look", "only", "come", "its",
                "over", "think", "also", "back", "after", "use", "two", "how", "our",
                "work", "first", "well", "way", "even", "new", "want", "because",
                "any", "these", "give", "day", "most", "us", "development",
                "information", "management", "technology", "communication",
                "relationship", "organization", "government", "education", "community",
                "environment", "international", "responsibility", "opportunity",
                "difference", "understanding", "challenging", "experience",
                "significant", "individual", "traditional", "performance",
                "approximately", "specifically", "cooperation", "participation",
                "establishment", "investigation", "interpretation", "implementation",
                "recommendation", "identification", "characterization",
                "representation", "transformation", "documentation", "administration",
                "consideration", "determination", "demonstration", "explanation",
                "application", "operation", "evaluation", "regulation", "innovation",
                "motivation", "collaboration", "calculation", "anticipation",
                "organization", "civilization", "hospitality", "availability",
                "accessibility", "responsiveness", "productivity", "effectiveness",
                "efficiency", "consistency", "reliability", "flexibility",
                "accountability", "transparency", "sustainability", "diversity",
                "creativity", "originality", "confidentiality", "authenticity",
                "integrity", "proactivity", "adaptability", "strategically",
                "systematically", "comprehensively", "simultaneously", "exceptionally",
                "fundamentally", "theoretically", "experimentally", "historically",
                "technologically", "environmentally", "economically", "psychologically",
                "sociologically", "philosophically", "methodologically",
                "interdisciplinary", "multidimensional", "unprecedented",
                "unquestionable", "unbelievable", "extraordinary", "revolutionary",

                "hello", "hi", "hey", "bye", "see", "you", "me", "us", "them", "we",
                "he", "she", "it", "they", "and", "or", "but", "so", "because", "if",
                "then", "when", "where", "why", "how", "what", "who", "which", "this",
                "that", "these", "those", "a", "an", "the", "is", "am", "are", "was",
                "were", "be", "been", "being", "have", "has", "had", "do", "does",
                "did", "done", "can", "could", "will", "would", "should", "might",
                "must", "shall", "need", "want", "like", "love", "hate", "think",
                "know", "feel", "say", "tell", "ask", "answer", "hear", "listen",
                "see", "look", "watch", "read", "write", "speak", "talk", "call",
                "text", "email", "work", "play", "eat", "drink", "cook", "clean",
                "wash", "dry", "buy", "sell", "pay", "save", "spend", "give", "take",
                "bring", "get", "go", "come", "leave", "stay", "live", "move",
                "walk", "run", "jump", "sit", "stand", "lie", "sleep", "wake", "dream",
                "hope", "wish", "try", "make", "do", "use", "find", "lose", "keep",
                "hold", "put", "take", "send", "receive", "open", "close", "start",
                "stop", "finish", "begin", "end", "wait", "hurry", "help", "thank",
                "sorry", "please", "yes", "no", "maybe", "okay", "sure", "right",
                "wrong", "good", "bad", "better", "worse", "best", "worst", "big",
                "small", "long", "short", "fast", "slow", "easy", "hard", "new",
                "old", "young", "early", "late", "now", "then", "today", "tomorrow",
                "yesterday", "morning", "afternoon", "evening", "night", "day",
                "week", "month", "year", "time", "hour", "minute", "second", "first",
                "last", "next", "before", "after", "during", "until", "while", "over",
                "under", "above", "below", "in", "on", "at", "by", "with", "for",
                "from", "to", "about", "around", "through", "between", "among",
                "near", "far", "here", "there", "everywhere", "somewhere", "anywhere",
                "nothing", "something", "everything", "anyone", "someone", "no one",
                "always", "never", "often", "sometimes", "usually", "today", "tonight",
                "tomorrow", "friend", "family", "home", "house", "room", "door",
                "window", "car", "bus", "train", "plane", "road", "street", "city",
                "town", "country", "world", "money", "job", "school", "class",
                "teacher", "student", "book", "pen", "paper", "phone", "computer"
            ];
            words = wordPool.sort(() => 0.5 - Math.random()).slice(0, 10);
        }

        function loadWords() {
            generateWords();
            wordDisplay.innerHTML = words.map((word, index) => 
                `<span id="word-${index}">${word}</span> `
            ).join('');
            currentIndex = 0;
            highlightCurrentWord();
        }

        function highlightCurrentWord() {
            document.querySelectorAll("#word-display span").forEach(span => {
                span.classList.remove("correct", "incorrect");
            });
            const currentWordElement = document.getElementById(`word-${currentIndex}`);
            if (currentWordElement) {
                currentWordElement.style.fontWeight = "bold";
            }
        }

        inputBox.addEventListener("input", (event) => {
            startTest();
            let typedWord = inputBox.value.trim().toLowerCase();
            let currentWord = words[currentIndex].toLowerCase();

            if (typedWord === currentWord && event.inputType === "insertText") {
                document.getElementById(`word-${currentIndex}`).classList.add("correct");
                correctWords++;
                correctChars += currentWord.length;
                wordCounter.textContent = `Words Completed: ${correctWords}`;
                charCounter.textContent = `Characters Typed: ${correctChars}`;
                currentIndex++;
                inputBox.value = "";
                
                if (currentIndex >= words.length) {
                    loadWords(); // Refresh words instead of ending the test
                }
                highlightCurrentWord();
            } else {
                if (currentWord.startsWith(typedWord)) {
                    document.getElementById(`word-${currentIndex}`).classList.remove("incorrect");
                } else {
                    document.getElementById(`word-${currentIndex}`).classList.add("incorrect");
                }
            }
        });

        function endTest() {
            clearInterval(timerInterval);
            inputBox.disabled = true;
            resultDisplay.innerHTML = `Typing Speed: ${correctWords} WPM, chars/min: ${correctChars}`;
            restartButton.style.display = "block";
            if (correctWords >= self.config.minimum_wpm) {
                nextButton.style.display = "block";
            } else {
                resultDisplay.innerHTML += `<br><br>NOTE: Need at least ${self.config.minimum_wpm} WPM to continue`
            }
            self.answer = {"wpm": correctWords, "cpm": correctChars};
        }

        function restartTest() {
            testStarted = false;
            currentIndex = 0;
            correctWords = 0;
            correctChars = 0;
            timer = self.config.timer;
            inputBox.disabled = false;
            inputBox.value = "";
            resultDisplay.textContent = "";
            timerDisplay.textContent = `Time: ${timer}s`;
            wordCounter.textContent = "Words Completed: 0";
            charCounter.textContent = "Characters Typed: 0";
            restartButton.style.display = "none";
            nextButton.style.display = "none";
            loadWords();
        }

        restartButton.onclick = restartTest;
        nextButton.onclick = () => self.taskCompleted();

        loadWords();
    }

    addStyles() {
        const style = document.createElement("style");
        this.style = style;
        style.textContent = `
        #test-container {
            font-family: Arial, sans-serif;
            text-align: center;
            max-width: 600px;
            margin: auto;
        }

        #test-container * {
            max-width: 100%;
            box-sizing: border-box;
        }

        #word-display {
            font-size: 20px;
            background: #f4f4f4;
            padding: 10px;
            border-radius: 5px;
        }
        .correct {
            color: green;
        }
        .incorrect {
            color: red;
            text-decoration: underline;
        }
        #input-box {
            width: 100%;
            font-size: 18px;
            padding: 8px;
            margin-top: 10px;
            text-align: center;
        }
        #timer {
            font-size: 24px;
            margin: 10px;
        }
        #word-counter, #char-counter {
            font-size: 20px;
            margin: 10px;
        }
        #result {
            font-size: 20px;
            font-weight: bold;
            margin-top: 20px;
        }
        .button-container {
            display: flex;
            justify-content: center;
            gap: 10px;
            margin-top: 20px;
        }
        #restart-button, #next-button {
            display: none;
            padding: 10px 20px;
            font-size: 18px;
            cursor: pointer;
            background-color: #4CAF50;
            color: white;
            border: none;
            border-radius: 4px;
        }
        #restart-button:hover, #next-button:hover {
            background-color: #45a049;
        }
        `;
        document.head.appendChild(style);
    }

    // Let the handler know that the test is completed
    taskCompleted() {
        this.handler.notifyTaskCompletion(this);
    }

    getResult() {
        return this.answer;
    }
}

// Self register class module to global variable. This is declared in the test_api.js
app_modules["TypingTest"] = TypingTest;