"use strict";

class TestLoader {
    constructor() {
        const params = new URLSearchParams(window.location.search);
        this.testId = params.get('testId');
        this.testFlowContainer = document.getElementById('test-flow-container');

        this.testFlowContainer.innerHTML = `
        <h4 style="text-align: center;">Loading test, please wait...</h4>
        `;
    }

    getTestConfig() {
        // Test not defined
        if(this.testId === null) {
            this.testFlowContainer.innerHTML = `
                <h4 style="text-align: center;">No testId defined in URL, unable to start test</h4>
            `;
        } else {
            this.fetchTestData(this.testId).then( ({ test, avatar }) => {
                if(test.response.ok && avatar.response.ok) {
                    //Proceed to render and start test
                    const script = document.createElement('script');
                    script.textContent = test.data.configCode;
                    document.body.appendChild(script);
                    //NOTE: TEST_CONFIG will be defined from data.configCode and will be available
                    //when parsed.
                    const flow_handler = new FlowHandler(test.data.title, this.testId, 
                                        test.data.companyName, avatar.data.avatarUrl, TEST_CONFIG);
                    flow_handler.init();
                } else {
                    if(!test.response.ok) {
                        this.testFlowContainer.innerHTML = `
                            <h4 style="text-align: center;">Test with ID: ${this.testId} does not exist or has expired.</h4>
                        `;
                    } else if(!avatar.response.ok) {
                        // TODO: Should you go hardcore on an image if not found? You might just
                        // continue the damn test.
                        this.testFlowContainer.innerHTML = `
                            <h4 style="text-align: center;">Unable to obtain company avatar</h4>
                        `;
                    }
                }
            });
        }
    }

    async fetchTestData(testId) {
        try {
            const {response: testResponse, data: testData} = await this.fetchTestById(testId);
            const {response: avatarResponse, data: avatarData} = await this.fetchCompanyAvatarUrl(testId);

            const toReturn = {
                test: {
                    response: testResponse,
                    data: testData
                },
                avatar: {
                    response: avatarResponse,
                    data: avatarData
                }
            };
            
            return toReturn;

        } catch (error) {
            throw error;
        }
    }

    async fetchTestById(testId) {
        try {
            const response = await fetch(`${API_URL}/test?testId=${testId}`);
            const data = await response.json();
            return {response, data};
        } catch (error) {
            throw error;
        }
    }

    async fetchCompanyAvatarUrl(testId) {
        try {
            const response = await fetch(`${API_URL}/public-avatar?testId=${testId}`);
            const data = await response.json();
            return {response, data};
        } catch (error) {
            throw error;
        }
    }
}

const testLoader = new TestLoader();
testLoader.getTestConfig();
