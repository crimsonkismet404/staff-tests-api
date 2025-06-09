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
            <li><a href="#settings">Settings</a></li>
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
        <label for="test-title">Test Title</label>
        <br>
        <input type="text" name="test-title" id="test-title" style="width: 100%;">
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
            this.mode = null;
            this.init = function() {
                //Initialize the code editor here instead of sending a script from the server
                this.codeEditorInstance = wp.codeEditor.initialize("test_js_editor");
                
                this.viewElement.querySelector('#test-submit-btn').addEventListener('click', () => {
                    const title = this.viewElement.querySelector('#test-title').value;
                    const configCode = this.codeEditorInstance.codemirror.getValue();
                    const {view, params} = app.parseUrl();
                    //TODO: This mode thing seems like a hack because we are getting the
                    //testId from the URL, which should be about right actually but I don't
                    //know if it's better to create some sort of state = {} object or
                    //something. JUst think about it again.
                    if(this.mode === 'new') {
                        app.fetchTestCreate({title, configCode});
                    } else if(this.mode === 'edit') {
                        console.log("clicked button to edit test!");
                        app.fetchTestUpdate({testId:params['testId'], title, configCode});
                    }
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
                    this.mode = 'new';
                    this.viewElement.querySelector('label[for="test-title"]').textContent = "New Test Title";
                    this.viewElement.querySelector('#test-title').value = "Untitled New Test";
                    this.viewElement.querySelector('#test-submit-btn').textContent = "Create Test";
                    this.viewElement.querySelector('#test-id').textContent = `Test ID: `;
                    this.viewElement.querySelector('#test-info').hidden = true;
                    this.codeEditorInstance.codemirror.setValue(templateConfig);
                } else {
                    if(!('testId' in params)) {
                        //No testId defined to edit a particular test, head to create a new one.
                        app.navigate('editor', {new:''}); //NOTE: Putting new like this seems a bit odd.
                    }
                    app.fetchTestById(params['testId']).then(data => {
                        this.mode = 'edit';
                        this.viewElement.querySelector('label[for="test-title"]').textContent = "Test Title";
                        this.viewElement.querySelector('#test-title').value = `${data.title}`;
                        this.viewElement.querySelector('#test-submit-btn').textContent = "Edit Test";
                        this.viewElement.querySelector('#test-id').textContent = `Test ID: ${params['testId']}`;
                        this.viewElement.querySelector('#test-info').hidden = false;
                        this.codeEditorInstance.codemirror.setValue(data['configCode']);
                    });
                }
            };
        }
        );

        this.createView('tests',
        `
        <div id="tests-container"></div>
        `,
        function(viewElement) {
            this.viewElement = viewElement;
            this.init = function() {
                this.testsContainer = this.viewElement.querySelector('#tests-container');
            }

            this.show = function(params) {
                this.tableSystem = new Table(this.testsContainer, {
                    title: "Your Tests",
                    onEdit: (testId, testData) => {
                        app.navigate('editor', {testId});
                    },
                    //TODO: Finish these brah
                    // onTakeTest: (testId, testData) => {
                    //     app.navigate('editor', {testId});
                    // },
                    // onDelete: (testId, testData) => {
                    //     app.navigate('editor', {testId});
                    // },
                });
                app.fetchAllTests(["title", "test_id", "created_at", "last_modified_at"]).then(data => {
                    console.log("Logging all test data");
                    console.log(data);
                    this.tableSystem.loadData(data);
                });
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

        this.createView('settings',
        `
        <h2>Settings</h2>
        <div id="settings-container"></div>
        `,
        function(viewElement) {
            this.viewElement = viewElement;
            this.init = function() {
                this.settingsContainer = this.viewElement.querySelector('#settings-container');
            }

            this.show = function() {
                // TODO: Retrieve tests and listing
                this.settingsContainer.innerHTML = `
                <h5>Coming soon!</h5>
                <ul>
                    <li>Change display name</li>
                    <li>Submit profile picture</li>
                    <li>Another setting</li>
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

    async fetchTestCreate(toSend) {
        try {
            const response = await fetch(`${API_URL}/test`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-WP-Nonce': portalData.nonce
                },
                body: JSON.stringify(toSend)
            });

            if(!response.ok) { 
                throw new Error(`Response status ${response.status}`);
            }

            const data = await response.json();
            console.log(data);

            //TODO: Decouple the toast behaviour so this function is purely for sending a 
            //request to the server. 
            this.toastSystem.show('success', 'Test created!', 'Entering edit mode', 5000);
            this.navigate('editor', {testId: data.testId});

        } catch (error) {
            this.toastSystem.show('error', 'Failed to create test', error, 5000);
            throw error;
        }
    }

    async fetchTestUpdate(toSend) {
        try {
            const response = await fetch(`${API_URL}/test`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'X-WP-Nonce': portalData.nonce
                },
                body: JSON.stringify(toSend)
            });

            if(!response.ok) { 
                throw new Error(`Response status ${response.status}`);
            }

            const data = await response.json();
            console.log(data);

            //TODO: Decouple the toast behaviour so this function is purely for sending a 
            //request to the server. 
            this.toastSystem.show('success', 'Test updated!', 'Still in editor mode', 5000);

        } catch (error) {
            this.toastSystem.show('error', 'Failed to update test', error, 5000);
            throw error;
        }
    }

    async fetchTestById(testId) {
        try {
            const response = await fetch(`${API_URL}/test?testId=${testId}`);
            const data = await response.json();
            return data
        } catch (error) {
            throw error;
        }
    }

    async fetchAllTests(fields = []) {
        try {
            let url = `${API_URL}/all-tests`;
            if(fields.length > 0) {
                const concatenatedFields = fields.join(',');
                url = `${API_URL}/all-tests?fields=${concatenatedFields}`;
            }

            const response = await fetch(url, {
                headers: {
                    'X-WP-Nonce': portalData.nonce
                }
            });
            const data = await response.json();
            return data
        } catch (error) {
            throw error;
        }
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

class Table {
    constructor(rootElement, options = {}) {
        this.root = typeof rootElement === 'string' ? document.getElementById(rootElement) : rootElement;
        this.options = {
            title: options.title || 'Test Management',
            onEdit: options.onEdit || this.defaultEdit.bind(this),
            onDelete: options.onDelete || this.defaultDelete.bind(this),
            onTakeTest: options.onTakeTest || this.defaultTakeTest.bind(this),
            ...options
        };
        
        this.currentSort = {
            column: null,
            direction: 'asc'
        };
        this.data = [];
        
        this.addStyles();
        this.render();
        this.setupSorting();
    }

    addStyles() {
        const styleId = 'table-component-styles';
        
        // Check if styles are already added
        if (document.getElementById(styleId)) {
            return;
        }

        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `
        .table-component {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background-color: #f8fafc;
            color: #334155;
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        .table-component *,
        .table-component *::before,
        .table-component *::after {
            box-sizing: border-box;
        }

        .table-component__container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }

        .table-component__header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 24px;
            margin: 0;
        }

        .table-component__title {
            font-size: 24px;
            font-weight: 600;
            margin: 0;
            padding: 0;
        }

        .table-component__table-container {
            overflow-x: auto;
        }

        .table-component__table {
            width: 100%;
            border-collapse: collapse;
            margin: 0;
            padding: 0;
        }

        .table-component__thead {
            background-color: #f1f5f9;
        }

        .table-component__th {
            text-align: left;
            padding: 16px 20px;
            font-weight: 600;
            color: #475569;
            font-size: 14px;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            border-bottom: 1px solid #e2e8f0;
            margin: 0;
        }

        .table-component__th--sortable {
            cursor: pointer;
            user-select: none;
            transition: all 0.2s ease;
            position: relative;
        }

        .table-component__th--sortable:hover {
            background-color: #e2e8f0;
            color: #334155;
        }

        .table-component__sort-indicator {
            display: inline-block;
            margin-left: 8px;
            font-size: 12px;
            opacity: 0.6;
            transition: opacity 0.2s ease;
        }

        .table-component__th--sortable:hover .table-component__sort-indicator {
            opacity: 1;
        }

        .table-component__sort-indicator--active {
            opacity: 1;
            color: #3b82f6;
        }

        .table-component__tbody {
            background: white;
        }

        .table-component__tr {
            border-bottom: 1px solid #e2e8f0;
            transition: all 0.2s ease;
            position: relative;
        }

        .table-component__tr:hover {
            background-color: #f8fafc;
            transform: translateY(-1px);
            box-shadow: 0 4px 8px -2px rgba(0, 0, 0, 0.1);
        }

        .table-component__td {
            padding: 16px 20px;
            font-size: 14px;
            vertical-align: middle;
            margin: 0;
        }

        .table-component__test-title {
            font-weight: 600;
            color: #1e293b;
        }

        .table-component__test-id {
            font-family: 'Monaco', 'Menlo', monospace;
            background-color: #e2e8f0;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 12px;
            color: #475569;
            display: inline-block;
        }

        .table-component__date-time {
            color: #64748b;
            font-size: 13px;
        }

        .table-component__actions {
            opacity: 0;
            transition: opacity 0.2s ease;
            display: flex;
            gap: 6px;
            justify-content: flex-end;
            margin: 0;
            padding: 0;
        }

        .table-component__tr:hover .table-component__actions {
            opacity: 1;
        }

        .table-component__action-btn {
            width: 32px;
            height: 32px;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s ease;
            font-size: 14px;
            margin: 0;
            padding: 0;
        }

        .table-component__take-btn {
            background-color: #10b981;
            color: white;
        }

        .table-component__take-btn:hover {
            background-color: #059669;
            transform: scale(1.1);
        }

        .table-component__edit-btn {
            background-color: #3b82f6;
            color: white;
        }

        .table-component__edit-btn:hover {
            background-color: #2563eb;
            transform: scale(1.1);
        }

        .table-component__delete-btn {
            background-color: #ef4444;
            color: white;
        }

        .table-component__delete-btn:hover {
            background-color: #dc2626;
            transform: scale(1.1);
        }

        .table-component__empty-state {
            text-align: center;
            padding: 60px 20px;
            color: #64748b;
        }

        .table-component__empty-icon {
            width: 64px;
            height: 64px;
            margin: 0 auto 16px auto;
            opacity: 0.5;
            display: block;
        }

        .table-component__empty-title {
            font-size: 18px;
            font-weight: 600;
            margin: 0 0 8px 0;
            color: #64748b;
        }

        .table-component__empty-text {
            margin: 0;
            color: #94a3b8;
        }

        @media (max-width: 768px) {
            .table-component__container {
                margin: 0 10px;
            }
            
            .table-component__th,
            .table-component__td {
                padding: 12px 16px;
            }
            
            .table-component__header {
                padding: 20px;
            }
            
            .table-component__title {
                font-size: 20px;
            }
        }
        `;
        
        document.head.appendChild(style);
    }

    render() {
        this.root.className = 'table-component';
        this.root.innerHTML = `
        <div class="table-component__container">
            <div class="table-component__header">
                <h1 class="table-component__title">${this.options.title}</h1>
            </div>
            
            <div class="table-component__table-container">
                <table class="table-component__table">
                    <thead class="table-component__thead">
                        <tr class="table-component__tr">
                            <th class="table-component__th table-component__th--sortable" data-sort="title">
                                Test Title
                                <span class="table-component__sort-indicator">↕️</span>
                            </th>
                            <th class="table-component__th">Test ID</th>
                            <th class="table-component__th table-component__th--sortable" data-sort="created_at">
                                Created At
                                <span class="table-component__sort-indicator">↕️</span>
                            </th>
                            <th class="table-component__th table-component__th--sortable" data-sort="last_modified_at">
                                Last Modified
                                <span class="table-component__sort-indicator">↕️</span>
                            </th>
                            <th class="table-component__th">Actions</th>
                        </tr>
                    </thead>
                    <tbody class="table-component__tbody">
                    </tbody>
                </table>
                
                <div class="table-component__empty-state" style="display: none;">
                    <svg class="table-component__empty-icon" fill="currentColor" viewBox="0 0 20 20">
                        <path fill-rule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zm0 4a1 1 0 011-1h6a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h6a1 1 0 110 2H4a1 1 0 01-1-1z" clip-rule="evenodd"></path>
                    </svg>
                    <h3 class="table-component__empty-title">No tests found</h3>
                    <p class="table-component__empty-text">Start by creating your first test.</p>
                </div>
            </div>
        </div>
        `;

        this.tbody = this.root.querySelector('.table-component__tbody');
        this.table = this.root.querySelector('.table-component__table');
        this.emptyState = this.root.querySelector('.table-component__empty-state');
        
        this.checkEmptyState();
    }

    addRow(testData) {
        // Add to internal data store
        this.data.push({ ...testData });
        const row = this.makeRowElement(testData);        
        this.tbody.appendChild(row);
        this.checkEmptyState();
        
        return row;
    }

    makeRowElement(testData) {
        const row = document.createElement('tr');
        row.className = 'table-component__tr';
        row.dataset.testId = testData.test_id;
        
        row.innerHTML = `
        <td class="table-component__td table-component__test-title">${testData.title}</td>
        <td class="table-component__td"><span class="table-component__test-id">${testData.test_id}</span></td>
        <td class="table-component__td table-component__date-time">${testData.created_at}</td>
        <td class="table-component__td table-component__date-time">${testData.last_modified_at}</td>
        <td class="table-component__td">
            <div class="table-component__actions">
                <button class="table-component__action-btn table-component__take-btn" title="Take Test">
                    ➡️
                </button>
                <button class="table-component__action-btn table-component__edit-btn" title="Edit Test">
                    ✏️
                </button>
                <button class="table-component__action-btn table-component__delete-btn" title="Delete Test">
                    🗑️
                </button>
            </div>
        </td>
        `;
        
        // Add event listeners
        const takeBtn = row.querySelector('.table-component__take-btn');
        const editBtn = row.querySelector('.table-component__edit-btn');
        const deleteBtn = row.querySelector('.table-component__delete-btn');
        
        takeBtn.addEventListener('click', () => this.options.onTakeTest(testData.test_id, testData));
        editBtn.addEventListener('click', () => this.options.onEdit(testData.test_id, testData));
        deleteBtn.addEventListener('click', () => this.handleDelete(testData.test_id, testData, row));

        return row;
    }

    deleteRow(testId) {
        const row = this.tbody.querySelector(`[data-test-id="${testId}"]`);
        if (row) {
            // Remove from internal data store
            this.data = this.data.filter(item => item.test_id !== testId);
            row.remove();
            this.checkEmptyState();
            return true;
        }
        return false;
    }

    updateRow(testId, newData) {
        const row = this.tbody.querySelector(`[data-test-id="${testId}"]`);
        if (row) {
            // Update internal data store
            const dataIndex = this.data.findIndex(item => item.test_id === testId);
            if (dataIndex !== -1) {
                this.data[dataIndex] = { ...newData };
            }
            
            // Update the data attribute
            row.dataset.testId = newData.test_id;
            
            // Update the content
            const cells = row.querySelectorAll('.table-component__td');
            cells[0].textContent = newData.title;
            cells[1].querySelector('.table-component__test-id').textContent = newData.test_id;
            cells[2].textContent = newData.created_at;
            cells[3].textContent = newData.last_modified_at;
            
            return true;
        }
        return false;
    }

    clear() {
        this.data = [];
        this.tbody.innerHTML = '';
        this.checkEmptyState();
    }

    loadData(testsArray) {
        this.clear();
        this.data = [...testsArray];
        this.renderRows();
    }

    handleDelete(testId, testData, row) {
        const result = this.options.onDelete(testId, testData);
        
        // If onDelete returns true or a promise that resolves to true, remove the row
        if (result === true) {
            // Remove from internal data store
            this.data = this.data.filter(item => item.test_id !== testId);
            row.remove();
            this.checkEmptyState();
        } else if (result && typeof result.then === 'function') {
            result.then(shouldDelete => {
                if (shouldDelete) {
                    // Remove from internal data store
                    this.data = this.data.filter(item => item.test_id !== testId);
                    row.remove();
                    this.checkEmptyState();
                }
            });
        }
    }

    checkEmptyState() {
        if (this.tbody.children.length === 0) {
            this.table.style.display = 'none';
            this.emptyState.style.display = 'block';
        } else {
            this.table.style.display = 'table';
            this.emptyState.style.display = 'none';
        }
    }

    defaultTakeTest(testId, testData) {
        console.log('Take test:', testId, testData);
        alert(`Starting test: ${testData.title}`);
    }

    defaultEdit(testId, testData) {
        console.log('Edit test:', testId, testData);
        console.log(`Default edit test id ${testId}`);
        console.log(testData);
        alert(`Edit test: ${testId}`);
    }

    defaultDelete(testId, testData) {
        console.log('Delete test:', testId, testData);
        return confirm(`Are you sure you want to delete test ${testId}?`);
    }

    getRowCount() {
        return this.tbody.children.length;
    }

    getAllData() {
        return [...this.data];
    }

    setupSorting() {
        const sortableHeaders = this.root.querySelectorAll('.table-component__th--sortable');
        
        sortableHeaders.forEach(header => {
            header.addEventListener('click', () => {
                const sortColumn = header.dataset.sort;
                this.sortBy(sortColumn);
            });
        });
    }

    sortBy(column) {
        // Toggle direction if same column, otherwise start with ascending
        if (this.currentSort.column === column) {
            this.currentSort.direction = this.currentSort.direction === 'asc' ? 'desc' : 'asc';
        } else {
            this.currentSort.column = column;
            this.currentSort.direction = 'asc';
        }

        // Sort the data
        this.data.sort((a, b) => {
            let valueA = a[column];
            let valueB = b[column];

            // Handle different data types
            if (column === 'title') {
                valueA = valueA.toLowerCase();
                valueB = valueB.toLowerCase();
            } else if (column === 'created_at' || column === 'last_modified_at') {
                valueA = new Date(valueA);
                valueB = new Date(valueB);
            }

            let comparison = 0;
            if (valueA > valueB) {
                comparison = 1;
            } else if (valueA < valueB) {
                comparison = -1;
            }

            return this.currentSort.direction === 'desc' ? comparison * -1 : comparison;
        });

        // Update sort indicators
        this.updateSortIndicators();

        // Re-render the table
        this.renderRows();
    }

    updateSortIndicators() {
        const sortableHeaders = this.root.querySelectorAll('.table-component__th--sortable');
        
        sortableHeaders.forEach(header => {
            const indicator = header.querySelector('.table-component__sort-indicator');
            const column = header.dataset.sort;
            
            if (column === this.currentSort.column) {
                indicator.textContent = this.currentSort.direction === 'asc' ? '↑' : '↓';
                indicator.classList.add('table-component__sort-indicator--active');
            } else {
                indicator.textContent = '↕️';
                indicator.classList.remove('table-component__sort-indicator--active');
            }
        });
    }

    renderRows() {
        // Clear existing rows
        this.tbody.innerHTML = '';
        
        // Add all rows from sorted data
        this.data.forEach(testData => {
            const row = this.makeRowElement(testData);
            this.tbody.appendChild(row);
        });
        
        this.checkEmptyState();
    }
}

//Making it global for debugging, might bundle it in a package or something.
// (function(){
    const portal = new ClientPortalApp();
// }());