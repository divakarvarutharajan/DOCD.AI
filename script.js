
const questions = [
    {
        question: "What is the normal resting membrane potential of a neuron?",
        options: ["+30 mV", "-70 mV", "-90 mV", "0 mV"],
        answer: 1,
        explanation: "The resting membrane potential of a typical neuron is approximately -70 mV."
    },
    {
        question: "Which cells produce pulmonary surfactant?",
        options: ["Type I pneumocytes", "Type II pneumocytes", "Alveolar macrophages", "Goblet cells"],
        answer: 1,
        explanation: "Type II pneumocytes produce surfactant."
    },
    {
        question: "Which vitamin deficiency causes scurvy?",
        options: ["Vitamin A", "Vitamin B12", "Vitamin C", "Vitamin D"],
        answer: 2,
        explanation: "Vitamin C is essential for collagen synthesis."
    },
    {
        question: "Which immunoglobulin crosses the placenta?",
        options: ["IgA", "IgM", "IgE", "IgG"],
        answer: 3,
        explanation: "IgG crosses the placenta and provides passive immunity."
    },
    {
        question: "What is a common cause of community-acquired pneumonia?",
        options: ["Streptococcus pneumoniae", "Mycoplasma pneumoniae", "Klebsiella pneumoniae", "Pseudomonas aeruginosa"],
        answer: 0,
        explanation: "Streptococcus pneumoniae is a major cause of community-acquired pneumonia."
    }
];

const STORAGE_KEY = "docdai_progress_v1";

let currentQuestion = 0;
let userAnswers = Array(questions.length).fill(null);
let timeLeft = 300;
let timerInterval = null;
let examStarted = false;
let examSubmitted = false;

let progress = loadProgress();

function loadProgress() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
            return JSON.parse(saved);
        }
    } catch (error) {
        console.log("Could not load saved progress.");
    }

    return {
        totalAttempted: 0,
        totalCorrect: 0,
        totalWrong: 0,
        examsCompleted: 0,
        bestScore: 0,
        history: []
    };
}

function saveProgress() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (error) {
        alert("Progress could not be saved in this browser.");
    }
}

function updateDashboard() {
    document.getElementById("total-attempted").textContent =
        progress.totalAttempted;

    document.getElementById("total-correct").textContent =
        progress.totalCorrect;

    const accuracy = progress.totalAttempted === 0
        ? 0
        : Math.round(
            progress.totalCorrect / progress.totalAttempted * 100
        );

    document.getElementById("total-accuracy").textContent =
        accuracy + "%";
}

function renderHistory() {
    let section = document.getElementById("history-section");

    if (!section) {
        section = document.createElement("section");
        section.id = "history-section";
        section.className = "card";

        document.querySelector("main").appendChild(section);
    }

    let historyHTML = `
        <p class="eyebrow">YOUR PERFORMANCE</p>
        <h2>Exam History</h2>
        <p>Exams completed: ${progress.examsCompleted}</p>
        <p>Best score: ${progress.bestScore} / 5</p>
    `;

    if (progress.history.length === 0) {
        historyHTML += "<p>No completed exams yet. Start practising!</p>";
    } else {
        progress.history.forEach(function (exam) {
            historyHTML += `
                <div class="review-item">
                    <strong>${exam.date}</strong>
                    <p>Score: ${exam.score} / ${exam.total}</p>
                    <p>Correct: ${exam.correct} | Wrong: ${exam.wrong}</p>
                    <p>Accuracy: ${exam.accuracy}%</p>
                </div>
            `;
        });
    }

    section.innerHTML = historyHTML;
}

function startExam() {
    if (examStarted) return;

    examStarted = true;

    document.getElementById("start-btn").disabled = true;
    document.getElementById("submit-btn").disabled = false;

    showQuestion();

    timerInterval = setInterval(function () {
        timeLeft--;

        let minutes = Math.floor(timeLeft / 60);
        let seconds = timeLeft % 60;

        document.getElementById("timer").textContent =
            String(minutes).padStart(2, "0") + ":" +
            String(seconds).padStart(2, "0");

        if (timeLeft <= 0) {
            submitExam(true);
        }
    }, 1000);
}

function showQuestion() {
    const q = questions[currentQuestion];

    document.getElementById("question").textContent = q.question;

    document.getElementById("question-number").textContent =
        "Question " + (currentQuestion + 1) +
        " of " + questions.length;

    document.getElementById("progress-bar").style.width =
        ((currentQuestion + 1) / questions.length * 100) + "%";

    const optionsDiv = document.getElementById("options");
    optionsDiv.innerHTML = "";

    q.options.forEach(function (option, index) {
        const button = document.createElement("button");

        button.className = "option";
        button.textContent =
            String.fromCharCode(65 + index) + ". " + option;

        if (userAnswers[currentQuestion] === index) {
            button.classList.add("selected");
        }

        button.disabled = examSubmitted;

        button.onclick = function () {
            selectAnswer(index);
        };

        optionsDiv.appendChild(button);
    });

    document.getElementById("previous-btn").disabled =
        currentQuestion === 0 || examSubmitted;

    document.getElementById("next-btn").disabled =
        currentQuestion === questions.length - 1 || examSubmitted;
}

function selectAnswer(index) {
    if (!examStarted || examSubmitted) return;

    userAnswers[currentQuestion] = index;
    showQuestion();
}

function nextQuestion() {
    if (currentQuestion < questions.length - 1) {
        currentQuestion++;
        showQuestion();
    }
}

function previousQuestion() {
    if (currentQuestion > 0) {
        currentQuestion--;
        showQuestion();
    }
}

function submitExam(timeUp = false) {
    if (!examStarted || examSubmitted) return;

    if (!timeUp && !confirm("Are you sure you want to submit your exam?")) {
        return;
    }

    examSubmitted = true;
    clearInterval(timerInterval);

    let correct = 0;
    let wrong = 0;
    let unanswered = 0;

    questions.forEach(function (q, index) {
        if (userAnswers[index] === null) {
            unanswered++;
        } else if (userAnswers[index] === q.answer) {
            correct++;
        } else {
            wrong++;
        }
    });

    const score = correct;
    const attempted = correct + wrong;

    const accuracy = attempted === 0
        ? 0
        : Math.round(correct / attempted * 100);

    // Update permanent statistics
    progress.totalAttempted += attempted;
    progress.totalCorrect += correct;
    progress.totalWrong += wrong;
    progress.examsCompleted++;

    progress.bestScore = Math.max(progress.bestScore, score);

    const examRecord = {
        date: new Date().toLocaleString(),
        score: score,
        total: questions.length,
        correct: correct,
        wrong: wrong,
        unanswered: unanswered,
        accuracy: accuracy
    };

    progress.history.unshift(examRecord);

    // Keep the latest 20 exams
    progress.history = progress.history.slice(0, 20);

    saveProgress();
    updateDashboard();
    renderHistory();

    document.getElementById("submit-btn").disabled = true;

    showQuestion();

    let review = "";

    questions.forEach(function (q, index) {
        const chosen = userAnswers[index];

        const status = chosen === null
            ? "Not attempted"
            : chosen === q.answer
            ? "Correct"
            : "Incorrect";

        const chosenText = chosen === null
            ? "Not answered"
            : q.options[chosen];

        review += `
            <div class="review-item">
                <strong>Q${index + 1}. ${q.question}</strong>
                <p class="${status === "Correct" ? "correct-text" : "wrong-text"}">
                    ${status}
                </p>
                <p>Your answer: ${chosenText}</p>
                <p>Correct answer: ${q.options[q.answer]}</p>
                <p>Explanation: ${q.explanation}</p>
            </div>
        `;
    });

    document.getElementById("result").innerHTML = `
        <h2>Exam Completed!</h2>
        <h1>${score} / ${questions.length}</h1>
        <p>Correct: ${correct}</p>
        <p>Wrong: ${wrong}</p>
        <p>Unanswered: ${unanswered}</p>
        <p>Accuracy: ${accuracy}%</p>
        <p>Marking: +1 correct | 0 wrong</p>
        ${timeUp ? "<p>Time is up!</p>" : ""}
        <h3>Answer Review</h3>
        ${review}
        <button class="start-btn" onclick="location.reload()">
            Try Again
        </button>
    `;

    document.getElementById("result").scrollIntoView({
        behavior: "smooth"
    });
}

// Load saved information when the app opens
updateDashboard();
renderHistory();
