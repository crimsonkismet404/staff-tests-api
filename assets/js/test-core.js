"use strict";

// Global variable for apps to self register when they are loaded.
let app_modules = {};
const API_URL = "/wp-json/stafftests/v1";

// All tasks will have a render, addStyles, getResult and taskCompleted methods. 
// Intermissions will be the only exception to having a getResult, since it's just for presentation. 
// Getting results from it should be skipped by the flow handler when building the final json.

class FirstPage {
    constructor(title, companyName, avatarUrl, testId) {
        // For now I don't see a need for a config object, this component will basically be 
        // a starting form and a checker for ads.

        this.title = title;
        this.companyName = companyName;
        this.avatarUrl = avatarUrl;
        this.testId = testId;

        this.adsStrictMode = TEST_CONFIG?.ads?.strict
        // NOTE: This is just to test the disable adblock warning and possibly continue to check
        //during the test and fail in case adblock was ever enabled.
        // this.adsStrictMode = false
        
        this.handler = undefined
        this.style = undefined
    }

    render(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            throw new Error(`Container with id ${containerId} not found`);
        }

        let imgElementStr = "";
        if(this.avatarUrl) {
            imgElementStr = `<img src=${this.avatarUrl} class="company-avatar">`;
        }

        // Create HTML string with all elements
        this.container.innerHTML = `
        <div class="container">
            <h1>Welcome!</h1>
            ${imgElementStr}
            <h5>${this.title}</h5>
            <h5>Test by: ${this.companyName}</h5>
            
            <form id="firstPageForm">
                <div class="form-group">
                    <label for="applicant-name">Your Name</label>
                    <input type="text" id="applicant-name" placeholder="Enter your full name" required />
                </div>

                <div class="form-group">
                    <label for="applicant-email">Email Address</label>
                    <input type="email" id="applicant-email" placeholder="your.email@example.com" required />
                </div>

                <p hidden id="adblock-warning" style="margin-bottom:20px">Note: Ad blocker must be disabled to take the test.</p>

                <button type="submit" class="submit-btn">Start Test</button>
            </form>

            <div class="success-message" id="userMessage"></div>
        </div>
        `;

        if(this.adsStrictMode) {
            document.getElementById("adblock-warning").hidden = false
        }

        const self = this;
        document.getElementById('firstPageForm').addEventListener('submit', function(e) {
            e.preventDefault();

            const submitButton = document.querySelector(".submit-btn");
            submitButton.disabled = true;
            
            const userMessage = document.getElementById('userMessage');
            userMessage.innerText = "Starting test, one moment...";
            userMessage.classList.add('show');
            userMessage.classList.replace('error-message', 'success-message');
            
            // Submit TestPreSubmission 
            self.applicantName = document.getElementById('applicant-name').value;
            self.applicantEmail = document.getElementById('applicant-email').value;
            const toSend = {
                testId: self.testId,
                applicantName: self.applicantName,
                applicantEmail: self.applicantEmail,
            }
            fetchTestPreSubmissionCreate(toSend).then( ({ response, data }) => {
                if(response.ok) {
                    //NOTE: Might forego checking the global object and just pass whether to check
                    //for ads as a parameter to FirstPage
                    if(self.adsStrictMode) {
                        detectAdblock().then(isBlocked => {
                            // Do something based on detection result
                            if(isBlocked) {
                                self.handler.abortTestAdblockDetected();
                            } else {
                                self.taskCompleted();
                            }
                        });
                    } else {
                        self.taskCompleted();
                    }
                }
            }).catch(error => {
                userMessage.classList.replace('success-message', 'error-message');
                userMessage.innerText = "Connection error. Please check your network and try again.";
                submitButton.disabled = false;
            });
        });

        // Add styles
        this.addStyles();
    }

    addStyles() {
        const style = document.createElement("style");
        style.id = "st-firstpage-css";
        this.style = style;
        style.textContent = `
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }

        .company-avatar {
            display: block;
            margin: 0 auto;
            margin-bottom: 30px;
        }

        .container {
            background: white;
            border-radius: 4px;
            padding: 40px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            border: 1px solid #e5e7eb;
            max-width: 480px;
            width: 100%;
        }

        .container::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.4), transparent);
            animation: shimmer 3s infinite;
            z-index: 1;
        }

        .container > * {
            position: relative;
            z-index: 2;
        }

        .container * {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            text-transform: none;
        }

        h1 {
            font-size: 2.5rem;
            font-weight: 700;
            color: #1f2937;
            text-align: center;
            margin-bottom: 2rem;
            letter-spacing: -0.02em;
        }

        h5 {
            font-size: 1.2rem;
            font-weight: 700;
            color: #1f2937;
            text-align: center;
            margin-bottom: 1rem;
            letter-spacing: -0.02em;
        }

        .form-group {
            margin-bottom: 1.5rem;
            position: relative;
        }

        .form-group:last-child {
            margin-bottom: 2rem;
        }

        label {
            display: block;
            font-weight: 600;
            color: #374151;
            margin-bottom: 0.5rem;
            font-size: 0.9rem;
            letter-spacing: 0.05em;
        }

        input {
            width: 100%;
            padding: 1rem 1.25rem;
            border: 2px solid #e5e7eb;
            border-radius: 4px;
            font-size: 1rem;
            background: #fff;
            outline: none;
        }

        input:focus {
            border-color: #667eea;
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }

        input:valid {
            border-color: #10b981;
        }

        input:invalid:not(:placeholder-shown) {
            border-color: #ef4444;
        }

        .submit-btn {
            width: 100%;
            padding: 1rem 2rem;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            border-radius: 4px;
            font-size: 1.1rem;
            font-weight: 600;
            cursor: pointer;
        }

        .submit-btn:hover {
            background: linear-gradient(135deg, #5a67d8 0%, #6b46c1 100%);
        }

        .success-message {
            background: #10b981;
            color: white;
            padding: 1rem;
            border-radius: 4px;
            text-align: center;
            font-weight: 600;
            margin-top: 1rem;
            opacity: 0;
        }

        .error-message {
            background:rgb(207, 25, 25);
            color: white;
            padding: 1rem;
            border-radius: 4px;
            text-align: center;
            font-weight: 600;
            margin-top: 1rem;
            opacity: 0;
        }

        .success-message.show {
            opacity: 1;
        }

        .error-message.show {
            opacity: 1;
        }

        @media (max-width: 480px) {
            .container {
                padding: 30px 20px;
            }
            
            h1 {
                font-size: 2rem;
            }
        }
        `;
        document.head.appendChild(style);
    }

    getResult() {
        throw new Error("Should not getResult from a FirstPage");
    }

    taskCompleted() {
        this.handler.notifyTaskCompletion(this);
    }
}

class LastPage {
    constructor(results) {
        this.results = results;

        this.style = undefined;
    }

    render(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            throw new Error(`Container with id ${containerId} not found`);
        }
        this.container.innerHTML = `
            <div class="container">
                <p>Uploading your answers, please wait...</p>
                <div class="spinner"></div>
            </div>
        `;
        
        if(this.style === undefined) {
            this.addStyles();
        }

        submitTestResults(this.results).then( ({response, data}) => {
            this.container.innerHTML = `
            <div class="container">
                <h1>Test completed!</h1>
                <div class="big-checkmark"></div>
                <p style="margin-bottom:10px;">Your submission ID is: ${data.submissionId}</p>
                <p>Please save this ID. The test creator might ask you for it to track your results.</p>
            </div>
            `;
        }).catch(error => {
            this.container.innerHTML = `
            <div class="container"">
                <b>Connection error - please try again</b>
                <p style="margin-bottom:20px;">
                    Your answers couldn't be uploaded. Check your internet connection and
                    click "Try Again" to resubmit.
                </p>
                <button class="retry-btn">Try Again</button>
            </div>
            `;

            const retryButton = document.querySelector('.retry-btn');
            retryButton.addEventListener('click', () => {
                this.render(containerId);
            });
        });
    }

    addStyles() {
        const style = document.createElement("style");
        this.style = style;
        style.id = "st-lastpage-css";
        style.textContent = `
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }

        .retry-btn {
            width: 100%;
            padding: 1rem 2rem;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            border-radius: 4px;
            font-size: 1.1rem;
            font-weight: 600;
            cursor: pointer;
        }

        .retry-btn:hover {
            background: linear-gradient(135deg, #5a67d8 0%, #6b46c1 100%);
        }

        .big-checkmark {
            width: 120px;
            height: 120px;
            background-color: #22c55e;
            border-radius: 50%;
            position: relative;
            box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);
            margin: 0 auto;
            margin-bottom: 40px;
        }

        .big-checkmark::after {
            content: '';
            position: absolute;
            left: 42px;
            top: 24px;
            width: 24px;
            height: 48px;
            border: solid white;
            border-width: 0 6px 6px 0;
            transform: rotate(45deg);
        }
        
        .spinner {
            margin: 0 auto;
            border: 4px solid #f3f3f3;
            border-top: 4px solid #3498db;
            border-radius: 50%;
            width: 20px;
            height: 20px;
            animation: spin 1s linear infinite;
        }

        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }

        .container {
            background: white;
            border-radius: 4px;
            padding: 40px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            border: 1px solid #e5e7eb;
            max-width: 480px;
            margin: 0 auto;
            width: 100%;
        }

        h1 {
            font-size: 2.5rem;
            font-weight: 700;
            color: #1f2937;
            text-align: center;
            margin-bottom: 2rem;
            letter-spacing: -0.02em;
        }

        h5 {
            font-size: 1.2rem;
            font-weight: 700;
            color: #1f2937;
            text-align: center;
            margin-bottom: 1rem;
            letter-spacing: -0.02em;
        }

        @media (max-width: 480px) {
            .container {
                padding: 30px 20px;
            }
            
            h1 {
                font-size: 2rem;
            }
        }
        `;
        document.head.appendChild(style);
    }
}

class Intermission {
    constructor(title, html, config = {}) {
        this.title = title
        this.html = html
        this.config = {
            buttonColor: config.buttonColor ?? '#4CAF50',
            nextButtonText: config.nextButtonText ?? 'Next',
        };
        
        this.handler = undefined
        this.style = undefined
    }

    render(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            throw new Error(`Container with id ${containerId} not found`);
        }

        // Create HTML string with all elements
        this.container.innerHTML = `
            <div class="intermission-container">
                <h3 style="text-align:center;">${this.title ?? ""}</h3>
                <div class="html-container">
                    ${this.html ?? ""}
                </div>
                <div class="nav-container">
                    <button class="next-button">${this.config.nextButtonText}</button>
                </div>
            </div>
        `;

        // Get next button and set onclick handler
        const nextButton = document.querySelector('.next-button');
        nextButton.onclick = () => this.taskCompleted();

        // Add styles
        this.addStyles();
    }

    addStyles() {
        const style = document.createElement("style");
        this.style = style;
        style.id = "st-intermission-css";
        style.textContent = `
            * {
                box-sizing: border-box;
            }

            body {
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
            }

            .intermission-container {
                background: white;
                border-radius: 4px;
                padding: 40px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
                border: 1px solid #e5e7eb;
                max-width: 480px;
                margin: 0 auto;
                width: 100%;
            }

            .intermission-container * {
                max-width: 100%;
                box-sizing: border-box;
            }
            
            .html-container {
                margin-bottom: 20px;
            }
            
            .nav-container {
                display: flex;
                justify-content: flex-end;
                margin-top: 20px;
            }
            
            .next-button {
                padding: 10px 20px;
                background-color: ${this.config.buttonColor};
                color: white;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-size: 16px;
            }
            
            .next-button:hover {
                background-color: ${this.config.buttonColor}dd;
            }
            
            .next-button:disabled {
                background-color: #cccccc;
                cursor: not-allowed;
            }
        `;
        document.head.appendChild(style);
    }

    getResult() {
        throw new Error("Should not getResult from an Intermission");
    }

    taskCompleted() {
        this.handler.notifyTaskCompletion(this);
    }
}

class TaskGroup {
    constructor(title, tasks, config = {}) {
        this.title = title
        this.tasks = tasks
        
        // Set up config
        this.config = {
            showProgressBar: config.showProgressBar ?? true,
            showTaskCounter: config.showTaskCounter ?? true,
        };
        
        for (let task of this.tasks) {
            task.handler = this;
        }

        this.currentTaskIndex = 0;

        this.handler = undefined;
        this.style = undefined;
    }

    render(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            throw new Error(`Container with id ${containerId} not found`);
        }

        // Create main Task group container
        this.taskGroupContainer = document.createElement('div');
        this.taskGroupContainer.id = 'task-group-container';
        document.body.appendChild(this.taskGroupContainer);

        // Create title
        const titleElement = document.createElement("h1");
        titleElement.textContent = this.title;
        this.taskGroupContainer.appendChild(titleElement);
        
        if (this.config.showTaskCounter) {
            this.taskCounterElement = document.createElement("h3");
            this.taskGroupContainer.appendChild(this.taskCounterElement);
        }

        // Create progress bar container if enabled
        if (this.config.showProgressBar) {
            const progressContainer = document.createElement("div");
            progressContainer.className = "progress-container";
            progressContainer.innerHTML = `
                <div id="progress-bar" class="progress-bar">
                    <div class="progress-fill"></div>
                </div>
            `;
            this.taskGroupContainer.appendChild(progressContainer);
        }

        // Create task specific container
        this.taskSpecificContainer = document.createElement('div');
        this.taskSpecificContainer.id = 'task-specific-container';
        this.taskGroupContainer.appendChild(this.taskSpecificContainer);

        // Add styles
        this.addStyles();

        // Append the taskGroupContainer to the main container
        this.container.appendChild(this.taskGroupContainer);

        // render first task
        this.renderTask(this.currentTaskIndex)
    }

    addStyles() {
        const style = document.createElement("style");
        this.style = style;
        style.id = "st-taskgroup-css"
        style.textContent = `
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }

            body {
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                /* min-height: 100vh; */
                /* display: flex; */
                /* align-items: center; */
                /* justify-content: center; */
                 padding: 20px;
            }

            #task-group-container {
                background: white;
                border-radius: 4px;
                padding: 40px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
                border: 1px solid #e5e7eb;
                max-width: 480px;
                margin: 0 auto;
                width: 100%;
            }

            #task-group-container > * {
                position: relative;
                z-index: 2;
            }

            #task-group-container h1 {
                font-size: 2.5rem;
                font-weight: 700;
                color: #1f2937;
                text-align: center;
                margin-bottom: 2rem;
                letter-spacing: -0.02em;
            }

            #task-group-container h5 {
                font-size: 1.2rem;
                font-weight: 700;
                color: #1f2937;
                text-align: center;
                margin-bottom: 1rem;
                letter-spacing: -0.02em;
            }

            .progress-container {
                    margin-bottom: 20px;
            }
            
            .progress-bar {
                width: 100%;
                height: 10px;
                background-color: #f0f0f0;
                border-radius: 5px;
                overflow: hidden;
            }
            
            .progress-fill {
                height: 100%;
                background-color: #4CAF50;
                width: 0%;
                transition: width 0.3s;
            }
        `;
        document.head.appendChild(style);
    }

    getResult() {
        const results = [];
        this.tasks.forEach((task) => {
            if (!(task instanceof Intermission)) {
                const r = task.getResult();
                results.push({
                    "title": task.title,
                    "result": r
                });
            }
        });
        return results;
    }

    taskCompleted() {
        // Notify FlowHandler to continue 
        this.handler.notifyTaskCompletion(this);
    }

    notifyTaskCompletion(task) {
        // console.log(`Sub Task ${task.title} completed!`);
        // Remove the task's style element from document head
        if (task.style) {
            document.head.removeChild(task.style);
        }
        const taskSpecificContainer = document.getElementById('task-specific-container');
        taskSpecificContainer.innerHTML = '';
        this.currentTaskIndex++;
        
        //Usually the handler refreshes ads in between Tasks, but a TaskGroup is one giant task,
        //so we have to let the handler know to please refresh ads as sub tasks are completed.
        this.handler.refreshAds();

        if (this.currentTaskIndex >= this.tasks.length) {
            // console.log("All sub tasks are done!");
            this.taskCompleted();
        } else {
            this.renderTask(this.currentTaskIndex);
        }
    }

    renderTask(index) {
        const taskSpecificContainer = document.getElementById('task-specific-container');
        // taskGroupContainer.innerHTML = '';
        this.tasks[index].render(taskSpecificContainer.id);
        this.updateProgressBar(index);
        this.updateTaskCounter();
    }

    updateTaskCounter() {
        if (this.taskCounterElement) {
            this.taskCounterElement.innerText = `${this.currentTaskIndex + 1} of ${this.tasks.length}`;
        }
    }

    // Update progress bar
    updateProgressBar(currentIndex) {
        const progressFill = this.taskGroupContainer.querySelector('.progress-fill');
        if (progressFill) {
            progressFill.style.width = ((currentIndex + 1) / this.tasks.length * 100) + "%";
        }
    }
}

class Question {
    //Question is a type of Task
    constructor(prompt, options = [], html="", config = {}) {
        if (prompt === undefined || prompt === "") {
            const msg = `Question has no prompt set. All questions must have a prompt so the user can answer it.
            If you want to simply show a page with information to the user, use Intermission instead.`;
            throw new Error(msg);
        }
        this.prompt = prompt;
        this.title = prompt;

        // options is not being defined or given values, this should not happen. If you don't want 
        // any question and answer, use Intermission instead.
        // If it is an empty string, this will also fail here.
        this.input_type = "multiple_choice_single" // default
        this.answer = undefined;
        if (config.allow_multiple_answers){
            this.input_type = "multiple_choice";
            this.answer = [];
        }
        if (options.length === 0) {
            const msg = `Question with prompt "${this.prompt}" has no options set. You can pass an array with
            options eg. ["Blue", "Red"] or set it to "open" or "text" for a textbox input from the user.`;
            throw new Error(msg);
        } else {
            // If it's an iterable, check if it's a string and the correct param.
            if (typeof options === "string") {
                if (options === "text" || options === "open") {
                    this.input_type = "text";
                } else {
                    throw new Error(`Question with string for param "options" that is not "text" or "open"`);
                }
            }
        }
        this.options = options;

        this.config = {
            optionSelectedColor: config.optionSelectedColor ?? '#4CAF50',
            buttonColor: config.buttonColor ?? '#4CAF50',
            maxWidth: config.maxWidth ?? '800px',
            fontFamily: config.fontFamily ?? 'Arial, sans-serif',
        };

        this.html = html;
        this.promptContainer = undefined;
        this.nextButton = undefined;
        
        this.handler = undefined;
        this.style = undefined;
    }

    // Initialize the task
    render(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            throw new Error(`Container with id ${containerId} not found`);
        }

        this.container.innerHTML = `
            <div class="question-container">
                <div class="prompt-container">
                    <div class="prompt">
                        <p>${this.prompt}</p>
                        <div class="html-container">
                            ${this.html ?? ""}
                        </div>
                    </div>
                </div>
                <div class="nav-container">
                    <button class="next-button">Next</button>
                </div>
            </div>
        `;
        this.promptContainer = this.container.querySelector('.prompt-container');

        // Get next button and set onclick handler
        this.nextButton = document.querySelector('.next-button');
        // nextButton disabled by default.
        this.nextButton.disabled = true;
        this.nextButton.onclick = () => this.taskCompleted();

        // Add styles
        this.addStyles();

        // Show prompt
        this.makeOptions();
    }

    // Add styles
    addStyles() {
        const style = document.createElement("style");
        this.style = style;
        style.id = "st-question-css";
        style.textContent = `
            .question-container {
                font-family: ${this.config.fontFamily};
                max-width: ${this.config.maxWidth};
                margin: auto;
            }

            .question-container * {
                max-width: 100%;
                box-sizing: border-box;
            }
            
            .prompt-container {
                padding: 15px;
                margin-bottom: 20px;
                border: 1px solid #ddd;
                border-radius: 5px;
            }
            
            .html-container {  
                width: 100%;
            }
            
            .options {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 10px;
                margin-top: 10px;
            }
            
            .option {
                padding: 10px;
                border: 1px solid #ccc;
                border-radius: 4px;
                cursor: pointer;
                transition: background-color 0.2s;
            }
            
            .option:hover {
                background-color: #f0f0f0;
            }
            
            .option.selected {
                background-color: ${this.config.optionSelectedColor};
                color: white;
            }

            .text-input {
                width: 100%;
                height: 150px;
                resize: vertical;
                box-sizing: border-box;
            }
            
            .nav-container {
                display: flex;
                justify-content: flex-end;
                margin-top: 20px;
            }
            
            .next-button {
                padding: 10px 20px;
                background-color: ${this.config.buttonColor};
                color: white;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-size: 16px;
            }
            
            .next-button:hover {
                background-color: ${this.config.buttonColor}dd;
            }
            
            .next-button:disabled {
                background-color: #cccccc;
                cursor: not-allowed;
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

    // Show the prompt
    makeOptions() {
        let optionsDiv;
        
        if (this.input_type === "multiple_choice_single") {
            // Add multiple choice buttons for the user to select from a list of pre-defined answers.
            // Only one option can be selected at once.

            // Create options container
            optionsDiv = document.createElement("div");
            optionsDiv.className = "options";
            
            // Create a button for each option.
            this.options.forEach((option) => {
                const optionElement = document.createElement("div");
                optionElement.className = "option";
                optionElement.textContent = option;
                // Select an answer
                optionElement.onclick = () => {
                    this.answer = option;
                    this.makeOptions(); // Refresh to show selection
                    // this.nextButton.disabled = false;
                }
                
                if (this.answer === option) {
                    optionElement.classList.add("selected");
                }
                
                optionsDiv.appendChild(optionElement);
            });
        } else if (this.input_type === "multiple_choice") {
            // Add multiple choice buttons for the user to select from a list of pre-defined answers.
            // Multiple answer can be selected at once.

            // Create options container
            optionsDiv = document.createElement("div");
            optionsDiv.className = "options";
            
            // Create a button for each option.
            this.options.forEach((option) => {
                const optionElement = document.createElement("div");
                optionElement.className = "option";
                optionElement.textContent = option;
                // Select an answer
                optionElement.onclick = () => {
                    const idx = this.answer.indexOf(option);
                    if (idx === -1) {
                        // Not found, add option to answer to toggle on
                        this.answer.push(option);
                    } else {
                        // Found, remove option from answer to toggle off
                        this.answer.splice(idx, 1);
                    }
                    this.makeOptions(); // Refresh to show selection
                }
                
                // Option in answer, toggle selected
                const idx = this.answer.indexOf(option);
                if (idx !== -1) {
                    optionElement.classList.add("selected");
                }
                
                optionsDiv.appendChild(optionElement);
            });
        } else if (this.input_type === "text") {
            // Add a textbox for the user to input a text answer.
            optionsDiv = document.createElement("textarea");
            optionsDiv.className = "text-input";
            optionsDiv.placeholder = "Enter your answer...";
            optionsDiv.oninput = (e) => {
                this.answer = e.target.value;
                this.nextButton.disabled = !this.answer;
            };
        } else {
            throw new Error(`Unrecognized input_type ${this.input_type}.`);
        }
        
        // NOTE: Recreating the options everytime might seem excessive.
        if (this.optionsDiv) {
            this.optionsDiv.remove();
        }
        this.optionsDiv = optionsDiv;
        this.promptContainer.appendChild(optionsDiv);

        // Handle if nextButton is enabled or disabled depending on the input_type
        if (this.input_type === "multiple_choice_single") {
            this.nextButton.disabled = this.answer === undefined;
        } else if (this.input_type === "multiple_choice") {
            this.nextButton.disabled = this.answer.length === 0;
        }
    }
}

class AdsManager {
    constructor(adsContainer) {
        this.adsContainer = adsContainer

        this.ads = {};

        this.ads["banner_320x50"] = {}
        this.ads["banner_320x50"]["atOptions"] = `
            atOptions = {
                'key' : '5284f8f038c99e44e47ded8045a5c836',
                'format' : 'iframe',
                'height' : 50,
                'width' : 320,
                'params' : {}
            };
        `;
        this.ads["banner_320x50"]["src"] = "//www.highperformanceformat.com/5284f8f038c99e44e47ded8045a5c836/invoke.js";

        this.ads["banner_300x250"] = {}
        this.ads["banner_300x250"]["atOptions"] = `
            atOptions = {
                'key' : '0595de4018ceb991bb4841a3dc95fcdb',
                'format' : 'iframe',
                'height' : 250,
                'width' : 300,
                'params' : {}
            };
        `;
        this.ads["banner_300x250"]["src"] = "//www.highperformanceformat.com/0595de4018ceb991bb4841a3dc95fcdb/invoke.js";

        this.ads["nativebanner"] = {};
        this.ads["nativebanner"]["containerId"] = "container-aabc2aca4c9b0b914562ab3a0ba3caf8";
        this.ads["nativebanner"]["src"] = "//pl27611267.revenuecpmgate.com/aabc2aca4c9b0b914562ab3a0ba3caf8/invoke.js";
        //After an native banner is loaded, the script loads the ad unit id inside a global window
        //variable. The name of this variable is constant across sessions, meaning it must be some
        //sort of a hash made from the id of the ad unit.
        //You need to unset or delete this variable so that you can refresh the ad, otherwise
        //the invoke.js will probably look if it's set and do nothing or garbage.
        this.ads["nativebanner"]["windowId"] = "_0x196a1559e34586fdb";
    }

    appendBanner(name) {
        //Render ads
        // REMEMBER THAT JAVASCRIPT ADDED IN .innerText IS NOT EVALUATED! You have to create the 
        //script element and append

        const bannerContainer = document.createElement("div");
        
        const scriptAtOptions = document.createElement('script');
        scriptAtOptions.innerHTML = this.ads[name]["atOptions"];

        const scriptInvoke = document.createElement('script');
        scriptInvoke.type = "text/javascript";
        scriptInvoke.src = this.ads[name]["src"];

        bannerContainer.appendChild(scriptAtOptions);
        bannerContainer.appendChild(scriptInvoke);

        this.adsContainer.appendChild(bannerContainer);
    }

    appendNativeBanner(name) {
        const adinfo = this.ads[name];
        
        //Unset the variable holding the ad unit id
        if (window[adinfo.windowId]) {
            delete window[adinfo.windowId];
        }

        const nativeBannerContainer = document.createElement('div');
        nativeBannerContainer.id = adinfo.containerId;
        
        const nativeBannerScript = document.createElement('script');
        nativeBannerScript.type = "text/javascript";
        nativeBannerScript.setAttribute("async", "async");
        nativeBannerScript.setAttribute("data-cfasync", "false");
        nativeBannerScript.src = adinfo.src;
        
        this.adsContainer.appendChild(nativeBannerContainer);
        this.adsContainer.appendChild(nativeBannerScript);
    }

    refreshAds() {
        console.log("refreshing ads");
        // clearing all ads
        this.adsContainer.innerHTML = "";

        this.appendNativeBanner("nativebanner");

        //TO FIX THE ISSUE, EACH AD NEEDS TO GO INTO A DIFFERENT DIV, NOT ALL IN THE SAME ONE
        //3 ads?
        // this.appendAd("300x250");
        // this.appendAd("320x50");
        
        // setTimeout(() => {
        //     console.log("FIRING TIMEOUT");
        //     this.appendAd("320x50");
        // }, 500);
    }
}

class FlowHandler {
    constructor(testTitle, testId, companyName, companyAvatarUrl, adsManager, config) {
        this.testTitle = testTitle;
        this.testId = testId;
        this.companyName = companyName;
        this.companyAvatarUrl = companyAvatarUrl;
        this.adsManager = adsManager;
        this.config = config;
        this.tests = parseTestConfig(this.config);

        // For DEBUG
        console.log(`Total questions ${questionCounter(this.tests)}`);

        // Put this FirstPage at the beginning.
        const firstPage = new FirstPage(this.testTitle, companyName, companyAvatarUrl, this.testId);
        this.tests.unshift(firstPage);
        
        // NOTE: Expecting the document where the javascript will be inserted to have the div
        // already created.
        this.flowContainer = document.getElementById('test-flow-container');
        for (let test of this.tests) {
            test.handler = this;
        }
        this.currentTest = 0;

        this.results = undefined;
    }

    init() {
        // Render first test to get things going
        this.renderTest(this.currentTest);
    }

    notifyTaskCompletion(test) {
        // console.log(`Test "${test.name || test.title}" completed!`);
        // Remove the test's style element from document head
        if (test.style) {
            document.head.removeChild(test.style);
        }
        this.currentTest++;
        if (this.currentTest >= this.tests.length) {
            // console.log("All tests are done!");
            this.endOfTests();
        } else {
            this.renderTest(this.currentTest);
        }
    }

    refreshAds() {
        //Let each test be able to tell the FlowHandler if they want ads refreshed.
        this.adsManager.refreshAds();
    }

    abortTestAdblockDetected() {
        this.flowContainer.innerHTML = `
        <p>
        Please disable your ad blocker to continue. 
        Ads help support the free version of this test.
        </p> 
        
        <p>Once disabled, reload the page to begin.</p>`;
    }

    renderTest(index) {
        const flowContainer = document.getElementById('test-flow-container');
        // Clear any previous test render before rendering the next.
        flowContainer.innerHTML = '';
        this.tests[index].render(flowContainer.id);        

        const currentTest = this.tests[index];
        if(!(currentTest instanceof FirstPage || currentTest instanceof LastPage)) {
            //Refresh ads by default when rendering a new test. This behaviour could change but
            //we'll see.
            this.refreshAds();
        }
    }

    endOfTests() {
        this.results = this.packageResultsForTestSubmission();
        // console.log(JSON.stringify(this.results));

        const lastPage = new LastPage(this.results);
        lastPage.render(this.flowContainer.id);

    }

    packageResultsForTestSubmission() {
        const firstPage = this.tests[0];
        const results = {
            "testId": this.testId,
            "applicantName": firstPage.applicantName,
            "applicantEmail": firstPage.applicantEmail,
            "sections": []
        };
        this.tests.forEach((test) => {
            if (!(test instanceof Intermission) && !(test instanceof FirstPage)) {
                const r = test.getResult();
                let resultStr = "result";
                if (test instanceof TaskGroup) {
                    resultStr = "tasks";
                }
                results.sections.push({
                    "title": test.title,
                    [resultStr]: r
                });
            }
        });

        return results;
    }
}

function base64Encode(str) {
    const bytes = new TextEncoder().encode(str);
    const binString = Array.from(bytes, (byte) => String.fromCodePoint(byte)).join("");
    return btoa(binString);
}

async function submitTestResults(results) {
    const sectionsStr = JSON.stringify(results.sections);
    const sectionsEncoded = base64Encode(sectionsStr);
    results.sections = [sectionsEncoded.substring(0, 10)];

    try {
        const response = await fetch(`${API_URL}/test-submission`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(results)
        });
        
        // console.log(JSON.stringify(results));
        const data = await response.json();
        return {response, data};
    } catch (error) {
        throw error;
    }
}

async function fetchTestPreSubmissionCreate(toSend) {
    // toSend requires testId, applicantName and applicantEmail
    try {
        const response = await fetch(`${API_URL}/test-pre-submission`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(toSend)
        });
        
        const data = await response.json();
        return {response, data};
    } catch (error) {
        throw error;
    }
}

/**
 * Detects ad blockers by testing multiple common ad network resources
 * @returns {Promise<boolean>} Promise resolving to true if ad blocker detected, false otherwise
 */
function detectAdblock() {
    return new Promise((resolve) => {
        // Track testing methods
        const testResults = [];
        let testsCompleted = 0;
        const totalTests = 3;
        
        function checkCompletion() {
            testsCompleted++;
            if (testsCompleted === totalTests) {
                let adBlockerDetected = false;
                testResults.forEach(test => {
                    if(test.result) {
                        adBlockerDetected = true;
                        // console.log(`Test ${test.name} was blocked. Adblock detected`);
                    }
                });
                resolve(adBlockerDetected);
            }
        }
        
        // Method 1: Google Ads Script Load Test
        function testGoogleAdsScript() {
            const test = {name: "GoogleAdsScript", result:false};
            
            const script = document.createElement('script');
            script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
            script.async = true;
            
            script.onload = () => {
                // Google Ads script: ALLOWED
                test.result = false;
                testResults.push(false);
                checkCompletion();
            };
            
            script.onerror = () => {
                // Google Ads script: BLOCKED
                test.result = true;
                testResults.push(test);
                checkCompletion();
            };
            
            document.head.appendChild(script);
        }
        
        // Method 2: DoubleClick Resource Test
        function testDoubleClick() {
            const test = {name: "DoubleClick Resource", result:false};
            
            const img = new Image();
            img.src = 'https://doubleclick.net/favicon.ico?r=' + Math.random();
            
            img.onload = () => {
                // DoubleClick resource: ALLOWED
                test.result = false
                testResults.push(test);
                checkCompletion();
            };
            
            img.onerror = () => {
                // DoubleClick resource: BLOCKED
                test.result = true;
                testResults.push(test);
                checkCompletion();
            };
        }
        
        // Method 3: Ad Element Classes Test
        function testAdElements() {
            const test = {name: "Ad element classes", result:false};
            
            // Create test elements with various ad-related classes
            const adElement = document.createElement('div');
            adElement.className = 'ad ad-banner adsbox pub_300x250 adsbygoogle';
            adElement.innerHTML = '&nbsp;';
            adElement.style.position = 'absolute';
            adElement.style.left = '-999px';
            adElement.style.height = '1px';
            adElement.style.width = '1px';
            document.body.appendChild(adElement);
            
            // Check if ad element is hidden
            setTimeout(() => {
                const style = window.getComputedStyle(adElement);
                const isBlocked = style.display === 'none' || 
                                 adElement.offsetHeight === 0 || 
                                 adElement.offsetParent === null ||
                                 !document.body.contains(adElement);
                
                test.result = isBlocked;
                testResults.push(test);
                
                // Clean up
                if (document.body.contains(adElement)) {
                    document.body.removeChild(adElement);
                }
                
                checkCompletion();
            }, 100);
        }
        
        // Run all tests
        testGoogleAdsScript();
        testDoubleClick();
        testAdElements();
    });
}

function questionCounter(tests) {
    let questionCounter = 0;
    tests.forEach(test => {
        if(test instanceof Question) {
            questionCounter += 1;
        } else if(test instanceof TaskGroup) {
            test.tasks.forEach(task => {
                if(task instanceof Question) {
                    questionCounter += 1;
                }
            });
        }
    });
    return questionCounter
}

function parseTestConfig(config) {
    const tests = []
    config.sections.forEach((section, index) => {
        try {
            tests.push(makeTask(section));
        } catch (error) {
            throw new Error(`Error in section #${index}: ${error}`);
        }
    });
    return tests;
}

function makeTask(section) {
    if (section.title === undefined) {
        throw new Error("title is not defined, all tasks must have a title.");
    }

    // Default type of section is question
    if (section.type === undefined || section.type === "question") {
        return new Question(section.title, section.options, section.html, section.config);
    } else if (section.type === "intermission") {
        return new Intermission(section.title, section.html);
    } else if (section.type === "app") {
        return new app_modules[section.appName](section.title, section.config);
    } else if (section.type === "group") {
        let nested_tasks = []
        // A task here is more like a sub-section. Might change in the future and keep it as a section. 
        // Nesting more than 2 levels is not a requirement at all. The name task is more of a naming convention
        // rather than a different thing entirely from a section.

        section.tasks.forEach((task, index) => {
            let nt;
            try {
                nt = makeTask(task);
            } catch (error) {
                throw new Error(`Issue in task #${index}: ${error}`);
            }
            nested_tasks.push(nt);
        });

        return new TaskGroup(section.title, nested_tasks, section.config);
    } else {
        throw new Error(`Unknown section type passed, got "${section.type}"`);
    }
}

// *** AUTOLOAD TEST ***
function loadTest() {
    const baked = BAKED_IN_TEST_CONFIG;
    const script = document.createElement('script');
    script.textContent = baked.configCode;
    document.body.appendChild(script);

    const testRootContainer = document.getElementById('test-root-container');

    const testFlowContainer = document.createElement('div');
    testFlowContainer.id = 'test-flow-container';

    const adsContainer = document.createElement('div');
    adsContainer.id = 'ads-container';

    testRootContainer.appendChild(testFlowContainer);
    testRootContainer.insertAdjacentElement('afterend', adsContainer);

    const adsManager = new AdsManager(adsContainer);

    //NOTE: TEST_CONFIG will be defined from baked.configCode and will be available
    //when parsed by adding a script element and appending it.
    const flow_handler = new FlowHandler(baked.title, baked.testId, 
                        baked.companyName, baked.avatarUrl, adsManager, TEST_CONFIG);

    flow_handler.init();
}

loadTest();