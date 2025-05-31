const config = {
    "testId": "test",
    "title": "Real State Appointment Scheduler",
    "sections":
    [
        {
            "type": "intermission",
            "title": "Introduction",
            "html": `
            <h3>This is a simple test environment. You will need to answer some questions.</h3>
            `
        },
        {
            "type": "group",
            "title": "This is a group!",
            "config": {
                "showProgressBar": true,
                "showTaskCounter": false,
            },
            "tasks": [
                {
                    "title": "How has your day been going?",
                    "html": `
                    <p>This is html <b>extra</b> stuff babe</p>
                    <p>The word extra has it's own style, check out the html</p>
                    `,
                    "options": ["Ok", "Bad"]
                },
                {
                    "title": "All right, what's for breakfast mate?",
                    "html": `<span style="font-weight: bold">You can select many!</span>`,
                    "config": {"allow_multiple_answers": true},
                    "options": ["Sammich", "Cereal", "Leftovers from dinner", "Skip"]
                },
                {
                    "title": "We also got open questions. So, what's on your mind?",
                    "options": "text"
                },
            ]
        },
        {
            "title": "Simple question, no group. Favorite movie?",
            "options": ["The Last Samurai", "Samurai Cop", "School Of Rock", "Black Knight"]
        }
    ]
}

// All tasks will have a render, addStyles, getResult and taskCompleted methods. 
// Intermissions will be the only exception to having a getResult, since it's just for presentation. 
// Getting results from it should be skipped by the flow handler when building the final json.

const flow_handler = new FlowHandler(config);
flow_handler.init();