"use strict";

class TestLoader {
    constructor() {
        const params = new URLSearchParams(window.location.search);
        this.testId = params.get('testId');
    }

    getTestConfig() {
        //TODO: Handle these cases gracefully by showing a message to the user:
        // Test not found (could not exist or expired.)
        // Test not defined
        if(this.testId === null) {
            console.log("No testId defined, unable to start test");
        } else {
            this.fetchTestById(this.testId).then(data => {
                const script = document.createElement('script');
                script.textContent = data.configCode;
                document.body.appendChild(script);
                //NOTE: TEST_CONFIG will be defined from data.configCode.
                const flow_handler = new FlowHandler(data.title, this.testId, TEST_CONFIG);
                flow_handler.init();
            });
        }
    }

    async fetchTestById(testId) {
        try {
            const response = await fetch(`${API_URL}/test?testId=${testId}`);
            const data = await response.json();
            return data;
        } catch (error) {
            throw error;
        }
    }
}

const testLoader = new TestLoader();
testLoader.getTestConfig();
