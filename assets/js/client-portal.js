"use strict";

const API_URL = "/wp-json/stafftests/v1";

class ClientPortalApp {
    //NOTE: This is the main component, and it requires a root element client-portal-root
    constructor() {
        this.views = {};
        this.controllers = {};
        this.root = document.querySelector('#client-portal-root');
        // Initialize the toast system
        const toastContainerElement = document.createElement('div');
        toastContainerElement.id = "toastContainer";
        toastContainerElement.className = "toast-system-container";
        this.root.appendChild(toastContainerElement);
        this.toastSystem = new ToastSystem(toastContainerElement);
        if(this.root) {
            addEventListener('DOMContentLoaded', () => {
                this.createAllViews();
                //this.showView('main');
                window.addEventListener('load', () => {
                    this.handleRouteChange();
                });
                window.addEventListener('hashchange', () => {
                    this.handleRouteChange();
                });
            });
        } else {
            console.log("Did not find #client-portal-root. Include an element with that id.");
        }
    }

    //TODO: Need to make the main menu view, test listing view and test editor view.
    //From main menu you can create new test(go to editor) or view existing tests(go to test listing)
    // main menu -> editor(new)
    // main menu -> tests
    
    // tests -> editor(edit)
    // tests -> (delete)
    // tests -> view submissions

    // view submissions

    // So far 4 views are needed: main, editor, tests, submissions

    handleRouteChange() {
        const { view, params } = this.parseUrl();
        this.showView(view, params);
    }

    parseUrl() {
        const hash = window.location.hash.slice(1);
        if (!hash) return { view: 'main', params: {} };
        
        const [view, queryString] = hash.split('?');
        const params = {};
        
        if (queryString) {
            new URLSearchParams(queryString).forEach((value, key) => {
                params[key] = value;
            });
        }
        
        return { view, params };
    }

    createView(viewName, html, controller) {
        const viewElement = document.createElement('div');
        viewElement.className = 'view';
        viewElement.id = `${viewName}-view`;
        viewElement.style.display = 'none';
        viewElement.innerHTML = html;
        
        this.root.appendChild(viewElement);
        this.views[viewName] = viewElement;

        this.controllers[viewName] = new controller(viewElement);
        this.controllers[viewName].init();
    }

    createAllViews() {
        const app = this; // Used as a reference when working inside view controller code.
        
        this.createView('main',
        `
        <h2>Welcome, ${portalData.userDisplayName}</h2>
        <p>This is your client portal.</p>
        <ul>
            <li><a href="#editor?new">Create New Test</a></li>
            <li><a href="#tests">View Existing Test</a></li>
            <li><a href="#submissions">View Submissions</a></li>
        </ul>
        `,
        function(viewElement) {
            this.viewElement = viewElement;
            this.init = function() {
                
            };
            
            this.show = function(params) {
                
            };
        }
        );

        this.createView('editor',
        `
        <label for="test_title">Test Title</label>
        <br>
        <input type="text" name="test_title" id="test_title" style="width: 100%;">
        <br><br>
        
        <div id=test-info hidden>
            <p id=test-id>Test ID: </p>
            <a href="">Click to see live!</a>
        </div>

        <label for="test_js_editor">JavaScript Code</label>
        <br>
        <textarea id="test_js_editor" name="test_js"></textarea>
        <br><br>

        <button id="test-submit-btn" type="submit">Edit Test</button>
        `,
        function(viewElement) {
            this.viewElement = viewElement;
            this.init = function() {
                //Initialize the code editor here instead of sending a script from the server
                this.codeEditorInstance = wp.codeEditor.initialize("test_js_editor");
                
                this.viewElement.querySelector('#test-submit-btn').addEventListener('click', () => {
                    const title = this.viewElement.querySelector('#test_title').value;
                    const configCode = this.codeEditorInstance.codemirror.getValue();
                    const toSend = {title, configCode};
                    this.submitTestCreation(toSend);
                    
                    // TODO: Modify this function to have "states" to determine if when you click
                    // it creates a new test or modifies an existing one. State might be hardcoded
                    // or determined by URL, hard to say which is better, but probably URL.
                });
            };
            
            this.show = function(params) {
                // Force a code editor refresh so the styling is not messed up because the 
                // textarea this depends on is not visible because the view is not visible.
                this.codeEditorInstance.codemirror.refresh();

                const templateConfig = [
                    'const config = {',
                    '   "sections":',
                    '   [',
                    '       {',
                    '           "type": "intermission",',
                    '           "title": "Introduction",',
                    '           "html": `',
                    '           <h3>Test Intro, say hi to the user!</h3>',
                    '           `',
                    '       },',
                    '       {',
                    '           "type": "group",',
                    '           "title": "This is a group!",',
                    '           "config": {',
                    '               "showProgressBar": true,',
                    '               "showTaskCounter": false,',
                    '           },',
                    '           "tasks": [',
                    '               {',
                    '                   "title": "How has your day been going?",',
                    '                   "html": `',
                    '                   <p>This is html <b>extra</b> stuff babe</p>',
                    '                   <p>The word extra has style, check out the html</p>',
                    '                   `,',
                    '                   "options": ["Ok", "Bad"]',
                    '               },',
                    '               {',
                    '                   "title": "All right, what are we having for breakfast mate?",',
                    '                   "html": `<span style="font-weight: bold">You can select many!</span>`,',
                    '                   "config": {"allow_multiple_answers": true},',
                    '                   "options": ["Sammich", "Cereal", "Leftovers from dinner", "Skip"]',
                    '               },',
                    '               {',
                    '                   "title": "We got open questions, what is on your mind?",',
                    '                   "options": "text"',
                    '               }',
                    '           ]',
                    '       }',
                    '   ]',
                    '};'
                ].join("\n");

                if ('new' in params) {
                    this.viewElement.querySelector('label[for="test_title"]').textContent = "New Test Title";
                    this.viewElement.querySelector('#test_title').value = "Untitled New Test";
                    this.viewElement.querySelector('#test-submit-btn').textContent = "Create Test";
                    this.viewElement.querySelector('#test-id').textContent = `Test ID: `;
                    this.viewElement.querySelector('#test-info').hidden = true;
                    this.codeEditorInstance.codemirror.setValue(templateConfig);
                } else {
                    if(!('testId' in params)) {
                        //No testId defined to edit a particular test, head to create a new one.
                        app.navigate('editor', {new:''}); //NOTE: Putting new like this seems a bit odd.
                    }
                    this.viewElement.querySelector('label[for="test_title"]').textContent = "Test Title";
                    this.viewElement.querySelector('#test-submit-btn').textContent = "Edit Test";
                    this.viewElement.querySelector('#test-id').textContent = `Test ID: ${params['testId']}`;
                    this.viewElement.querySelector('#test-info').hidden = false;
                }
            };

            this.submitTestCreation = async function(toSend) {
                try {
                    const response = await fetch(`${API_URL}/test`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-WP-Nonce': portalData.nonce
                        },
                        body: JSON.stringify(toSend)
                    });

                    const data = await response.json();
                    console.log(data);

                    if(response.ok) {
                        app.toastSystem.show('success', 'Test created!', 'Entering edit mode', 5000);
                        app.navigate('editor', {testId: data.testId});
                    } else {
                        app.toastSystem.show('error', 'Failed to create test', `${response.status} - ${data.message}`, 5000);
                    }
                } catch (error) {
                    app.toastSystem.show('error', 'Failed to create test', error, 5000);
                    throw error;
                }
            }
        }
        );

        this.createView('tests',
        `
        <h2>Your Tests</h2>
        <div id="tests-container"></div>
        `,
        function(viewElement) {
            this.viewElement = viewElement;
            this.init = function() {
                this.testsContainer = this.viewElement.querySelector('#tests-container');
            }

            this.show = function(params) {
                // TODO: Retrieve tests and listing
                if('testId' in params) {
                    this.testsContainer.innerHTML = `
                    <h5>Looking for test with id: ${params.testId}</h5>
                    `;
                this.fetchTestById(params.testId);
                } else {
                    this.testsContainer.innerHTML = `
                    <h5>Looking for many tests at once, coming soon!</h5>
                    <ul>
                        <li>Test 1</li>
                        <li>Test 2</li>
                        <li>Test 3</li>
                    </ul>
                    `;
                }
                
            }

            this.fetchTestById = async function(testId) {
                try {
                    const response = await fetch(`${API_URL}/test?testId=${testId}`);
                    const data = await response.json();
                    return data
                } catch (error) {
                    throw error;
                }
            }
        }
        );

        this.createView('submissions',
        `
        <h2>Recent Submissions</h2>
        <div id="submissions-container"></div>
        `,
        function(viewElement) {
            this.viewElement = viewElement;
            this.init = function() {
                this.submissionsContainer = this.viewElement.querySelector('#submissions-container');
            }

            this.show = function() {
                // TODO: Retrieve tests and listing
                this.submissionsContainer.innerHTML = `
                <h5>Coming soon!</h5>
                <ul>
                    <li>Submission 1</li>
                    <li>Submission 2</li>
                    <li>Submission 3</li>
                </ul>
                `;
            }
        }
        );
        // NOTE: For dealing with the code editor, you can use 
        // this.codeEditorInstance.codemirror.getValue() to get the code inside and
        // this.codeEditorInstance.codemirror.setValue(codeText) to set it
        // There is also a save() function that basically sets the textarea.value to what it's
        // actually in the codemirror box. I don't think I will use it, I would rather just
        // retrieve the code for uploading.
    }

    showView(viewName, params) {
        // Hide all views
        Object.values(this.views).forEach(view => {
            view.style.display = 'none';
        });

        // Show only the requested view
        this.views[viewName].style.display = 'block';

        // Call view controller.
        // NOTE: show is mostly to react to parameter changes with the same view because 
        // the view html was previously rendered.
        this.controllers[viewName].show(params);
    }

    navigate(viewName, params = {}) {
        // Navigate programmatically
        // ex. navigate('edit', { testId: '123' });
        let hash = `#${viewName}`;
        if (Object.keys(params).length > 0) {
            hash += `?${new URLSearchParams(params).toString()}`;
        }
        window.location.hash = hash;
    }
}

class ToastSystem {
    constructor(toastContainerElement) {
        if (toastContainerElement == null) {
            throw new Error("toastContainerElement is null");
        }
        this.container = toastContainerElement;
        this.toasts = [];
        this.addStyles();
    }

    addStyles() {
        if (document.getElementById('toast-system-css')) {
            // Already injected
            return;
        }
        const style = document.createElement('style');
        style.id = 'toast-system-css';
        style.textContent = `

        .demo-buttons {
            margin-bottom: 20px;
        }

        .demo-buttons button {
            margin: 5px;
            padding: 10px 15px;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
        }

        .btn-success { background-color: #28a745; color: white; }
        .btn-error { background-color: #dc3545; color: white; }
        .btn-warning { background-color: #ffc107; color: black; }
        .btn-info { background-color: #17a2b8; color: white; }

        /* Toast Container - Scoped */
        .toast-system-container {
            position: fixed;
            top: 50px;
            right: 20px;
            z-index: 1000;
            max-width: 300px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        /* Toast Styles - Scoped */
        .toast-system-container .toast {
            display: flex;
            align-items: center;
            padding: 12px 16px;
            margin-bottom: 10px;
            border-radius: 6px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
            min-height: 50px;
            position: relative;
            overflow: hidden;
        }

        .toast-system-container .toast.show {
            opacity: 1;
            transform: translateX(0);
        }

        .toast-system-container .toast.hide {
            opacity: 0;
            transform: translateX(100%);
        }

        /* Toast Types - Scoped */
        .toast-system-container .toast.success {
            background-color: #d4edda;
            border-left: 4px solid #28a745;
            color: #155724;
        }

        .toast-system-container .toast.error {
            background-color: #f8d7da;
            border-left: 4px solid #dc3545;
            color: #721c24;
        }

        .toast-system-container .toast.warning {
            background-color: #fff3cd;
            border-left: 4px solid #ffc107;
            color: #856404;
        }

        .toast-system-container .toast.info {
            background-color: #d1ecf1;
            border-left: 4px solid #17a2b8;
            color: #0c5460;
        }

        /* Toast Content - Scoped */
        .toast-system-container .toast-content {
            flex: 1;
            font-size: 14px;
            line-height: 1.4;
        }

        .toast-system-container .toast-title {
            font-weight: bold;
            margin-bottom: 2px;
        }

        .toast-system-container .toast-message {
            opacity: 0.9;
        }

        /* Close Button - Scoped */
        .toast-system-container .toast-close {
            background: none;
            border: none;
            font-size: 18px;
            cursor: pointer;
            padding: 0;
            margin-left: 10px;
            opacity: 0.7;
            width: 20px;
            height: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .toast-system-container .toast-close:hover {
            opacity: 1;
        }

        /* Progress Bar - Scoped */
        .toast-system-container .toast-progress {
            position: absolute;
            bottom: 0;
            left: 0;
            height: 3px;
            background-color: rgba(0, 0, 0, 0.2);
            transition: width linear;
        }
        `;
        document.head.appendChild(style);
    }

    show(type = 'info', title = '', message = '', duration = 5000) {
        const toast = this.createToast(type, title, message, duration);
        this.container.appendChild(toast);
        this.toasts.push(toast);

        // Trigger animation
        setTimeout(() => {
            toast.classList.add('show');
        }, 10);

        // Auto remove
        if (duration > 0) {
            this.startProgressBar(toast, duration);
            setTimeout(() => {
                this.remove(toast);
            }, duration);
        }

        return toast;
    }

    createToast(type, title, message, duration) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        toast.innerHTML = `
            <div class="toast-content">
                ${title ? `<div class="toast-title">${title}</div>` : ''}
                ${message ? `<div class="toast-message">${message}</div>` : ''}
            </div>
            <button class="toast-close" onclick="toastSystem.remove(this.parentElement)">&times;</button>
            ${duration > 0 ? '<div class="toast-progress"></div>' : ''}
        `;

        return toast;
    }

    startProgressBar(toast, duration) {
        const progressBar = toast.querySelector('.toast-progress');
        if (progressBar) {
            progressBar.style.width = '100%';
            setTimeout(() => {
                progressBar.style.width = '0%';
                progressBar.style.transitionDuration = duration + 'ms';
            }, 10);
        }
    }

    remove(toast) {
        if (toast && toast.parentElement) {
            toast.classList.remove('show');
            toast.classList.add('hide');
            
            setTimeout(() => {
                if (toast.parentElement) {
                    toast.parentElement.removeChild(toast);
                }
                this.toasts = this.toasts.filter(t => t !== toast);
            }, 300);
        }
    }

    clear() {
        this.toasts.forEach(toast => this.remove(toast));
    }
}

//Making it global for debugging, might bundle it in a package or something.
// (function(){
    const portal = new ClientPortalApp();
// }());