"use strict";

// Global variable for apps to self register when they are loaded.
let app_modules = {};
const API_URL = "/wp-json/stafftests/v1";

class Intermission {
    constructor(title, html, config = {}) {
        this.title = title
        this.html = html
        this.htmlContainerDoc = undefined; // Used to access the iframe of user defined html.
        this.config = {
            buttonColor: config.buttonColor ?? '#4CAF50',
            maxWidth: config.maxWidth ?? '800px',
            fontFamily: config.fontFamily ?? 'Arial, sans-serif'
        };
        
        this.handler = undefined
        this.style = undefined
    }

    render(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            throw new Error(`Container with id ${containerId} not found`);
        }

        let makeIframe = false;
        let IframeHTML = '';
        if (typeof this.html === "string" && this.html.length !== 0) {
            makeIframe = true;
            IframeHTML = '<iframe class="html-container"></iframe>';
        }

        // Create HTML string with all elements
        const htmlString = `
            <div class="intermission-container">
                <h1>${this.title ?? ""}</h1>
                ${IframeHTML}
                <div class="nav-container">
                    <button class="next-button">Next</button>
                </div>
            </div>
        `;
        
        this.container.innerHTML = htmlString;
        if (makeIframe) {
            const htmlContainer = document.querySelector(".html-container");
            this.htmlContainerDoc = appendHTMLToIframe(htmlContainer, this.html);
            iframeResize({
                license: 'GPLv3',
                log: 'collapsed',
                waitForLoad: true,
            }, ".html-container");
        }
        // Get next button and set onclick handler
        const nextButton = document.querySelector('.next-button');
        nextButton.onclick = () => this.taskCompleted();

        // Add styles
        this.addStyles();
    }

    addStyles() {
        const style = document.createElement("style");
        this.style = style;
        style.textContent = `
            .intermission-container {
                font-family: ${this.config.fontFamily};
                max-width: ${this.config.maxWidth};
                margin: 0 auto;
                padding: 20px;

                h1 {
                    all: revert;
                }
            }

            .intermission-container * {
                max-width: 100%;
                box-sizing: border-box;
            }
            
            .html-container {
                border: none;
                width: 100%;
                height: 100vh;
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
            progressBarColor: config.progressBarColor ?? '#4CAF50',
            fontFamily: config.fontFamily ?? 'Arial, sans-serif',
            maxWidth: config.maxWidth ?? '800px',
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
            console.log("Creating progress bar")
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
        style.textContent = `
            #task-group-container {
                font-family: ${this.config.fontFamily};
                max-width: ${this.config.maxWidth};
                margin: 0 auto;
                padding: 20px;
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
                background-color: ${this.config.progressBarColor};
                width: 0%;
                transition: width 0.3s;
            }
        `;
        document.head.appendChild(style);
    }

    getResult() {
        const results = [];
        this.tasks.forEach((task) => {
            if (task instanceof Intermission !== true) {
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
        console.log("Notifying FlowHandler");
        this.handler.notifyTaskCompletion(this);
    }

    notifyTaskCompletion(task) {
        console.log(`Sub Task ${task.title} completed!`);
        // Remove the task's style element from document head
        if (task.style) {
            document.head.removeChild(task.style);
        }
        const taskSpecificContainer = document.getElementById('task-specific-container');
        taskSpecificContainer.innerHTML = '';
        this.currentTaskIndex++;
        if (this.currentTaskIndex >= this.tasks.length) {
            console.log("All sub tasks are done!");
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

        this.promptContainer = undefined;
        this.html = html;
        this.htmlContainerDoc = undefined;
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

        let makeIframe = false;
        let IframeHTML = '';
        if (typeof this.html === "string" && this.html.length !== 0) {
            makeIframe = true;
            IframeHTML = '<iframe class="html-container"></iframe>';
        }

        const htmlString = `
            <div class="question-container">
                <div class="prompt-container">
                    <div class="prompt">
                        <p>${this.prompt}</p>
                        ${IframeHTML}
                    </div>
                </div>
                <div class="nav-container">
                    <button class="next-button">Next</button>
                </div>
            </div>
        `;

        this.container.innerHTML = htmlString;
        this.promptContainer = this.container.querySelector('.prompt-container');
        if (makeIframe) {
            const htmlContainer = document.querySelector(".html-container");
            this.htmlContainerDoc = appendHTMLToIframe(htmlContainer, this.html);
            iframeResize({
                license: 'GPLv3',
                log: 'collapsed',
                waitForLoad: true,
            }, ".html-container");
        }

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
                border: none;  
                width: 100%;
                height: 100vh;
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
            if (this.answer.length === 0) {
                this.nextButton.disabled = true;
            } else {
                this.nextButton.disabled = false;
            }
        }
    }
}

class FlowHandler {
    constructor(config) {
        this.config = config
    }

    internal_init() {
        console.log("Hey loaded, config?");
        this.tests = parseTestConfig(this.config);

        // Create first special intermission for name and email.
        const firstInterHTML = `
            <label for="name">Enter your name</label>
            <input type="text" id="applicant_name" size="30" required />
            <br><br>

            <label for="email">Enter your email</label>
            <input type="email" id="applicant_email" pattern=".+@example\.com" size="30" required />
        `;
        const firstInter = new Intermission(this.config.title, firstInterHTML);

        // Put this intermission at the beginning.
        this.tests.unshift(firstInter);
        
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
        document.addEventListener('DOMContentLoaded', () => {
            this.internal_init();
            this.renderTest(this.currentTest);
        });
    }

    notifyTaskCompletion(test) {
        console.log(`Test "${test.name || test.title}" completed!`);
        // Remove the test's style element from document head
        if (test.style) {
            document.head.removeChild(test.style);
        }
        this.currentTest++;
        if (this.currentTest >= this.tests.length) {
            console.log("All tests are done!");
            this.endOfTests();
        } else {
            this.renderTest(this.currentTest);
        }
    }

    renderTest(index) {
        const flowContainer = document.getElementById('test-flow-container');
        // Handle special case of getting info from the first intermission.
        if (index === 1) {
            const prevTestDoc = this.tests[0].htmlContainerDoc;
            this.applicantName = prevTestDoc.getElementById("applicant_name").value;
            this.applicantEmail = prevTestDoc.getElementById("applicant_email").value;

            console.log(`applicantName: ${this.applicantName} applicantEmail: ${this.applicantEmail}`);
        }
        // Clear any previous test render before rendering the next.
        flowContainer.innerHTML = '';
        this.tests[index].render(flowContainer.id);
    }

    endOfTests() {
        this.flowContainer.innerHTML = '<h1>All tests are done!</h1>';
        const results = {
            "test_id": this.config.test_id,
            "applicant_name": this.applicantName,
            "applicant_email": this.applicantEmail,
            "sections": []
        };
        this.tests.forEach((test) => {
            if (test instanceof Intermission !== true) {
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
        this.results = results;
        console.log(JSON.stringify(results));
        
        async function submitTestResults() {
            try {
                const response = await fetch(`${API_URL}/test-submission`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(results)
                });
                
                const data = await response.json();
                console.log(data);
                // return data;
            } catch (error) {
                console.error('Submission error:', error);
                throw error;
            }
        }

        submitTestResults();

    }
}

function appendHTMLToIframe(iframeElement, htmlString) {
    // Returns iframe document.
    const doc = iframeElement.contentDocument;
    const docHTML = `
    <!DOCTYPE html>
    <html>
    <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            html, body {
                margin: 0;
                padding: 0;
            }

        </style>
        <script src="${iframeResizerChildData.scriptPath}"></script>
    </head>
    <body>
        ${htmlString ?? ""}
    </body>
    </html>
    `
    doc.open();
    doc.write(docHTML);
    doc.close();
    
    return doc;
}

function parseTestConfig(config) {
    if (config.test_id === undefined) {
        throw new Error("Test doesn't have an test_id, should have one.")
    }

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

