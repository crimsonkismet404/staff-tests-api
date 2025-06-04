"use strict";

const API_URL = "/wp-json/stafftests/v1";

class ClientPortalApp {
    //NOTE: This is the main component, and it requires a root element client-portal-root
    constructor() {
        this.views = {};
        this.controllers = {};
        this.root = document.querySelector('#client-portal-root');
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
        <label for="test_title">Test Title:</label>
        <br>
        <input type="text" name="test_title" id="test_title" style="width: 100%;">
        <br><br>

        <label for="test_js_editor">JavaScript Code:</label>
        <br>
        <textarea id="test_js_editor" name="test_js"></textarea>
        <br><br>

        <button id="test-submit-btn" type="submit">Create Test</button>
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

                    async function submitTestCreation() {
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
                        } catch (error) {
                            console.error('submitTestCreation error:', error);
                            throw error;
                        }
                    }

                    submitTestCreation();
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
                    this.viewElement.querySelector('label[for="test_title"]').textContent = "New Test Title:";
                    this.viewElement.querySelector('#test_title').value = "Untitled New Test";
                    this.codeEditorInstance.codemirror.setValue(templateConfig);
                }
            };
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

            this.show = function() {
                // TODO: Retrieve tests and listing
                this.testsContainer.innerHTML = `
                <h5>Coming soon!</h5>
                <ul>
                    <li>Test 1</li>
                    <li>Test 2</li>
                    <li>Test 3</li>
                </ul>
                `;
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

//Making it global for debugging, might bundle it in a package or something.
// (function(){
    const portal = new ClientPortalApp();
// }());