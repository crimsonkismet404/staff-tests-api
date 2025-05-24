const config = {
    "test_id": "testenv-7845121788",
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
            "type": "intermission",
            "title": "No HTML intermission, check iframe"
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
                    <style>
                        span { color: red; }
                    </style>
                    <p>This is html <span>extra</span> stuff babe</p>
                    <p>The word extra has it's own style, check out the html</p>
                    <script>
                        //try {
                            // Try to navigate parent page (should fail)
                        //    window.top.location = 'https://example.com';
                        //} catch (e) {
                        //    console.log('[PASS] Top-level navigation blocked:', e);
                        //}

                        try {
                            // Try to access parent DOM (should fail)
                            console.log(window.parent.document.body.innerHTML);
                        } catch (e) {
                            console.log('[PASS] Parent DOM access blocked:', e);
                        }

                        //try {
                            // Try to open a popup (should fail)
                        //    const w = window.open('https://example.com');
                        //    if (w) {
                        //    console.warn('[FAIL] Popup allowed!');
                        //    } else {
                        //    console.log('[PASS] Popup blocked.');
                        //    }
                        //} catch (e) {
                        //    console.log('[PASS] Popup error:', e);
                        //}

                        // Check origin (should be null for blob URLs or sandboxed srcdoc)
                        console.log('[INFO] document.origin:', location.origin);

                        // Visual signal
                        document.body.style.backgroundColor = 'lightgreen';
                    </script>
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
                {
                    "type": "intermission",
                    "title":"IT'S WORKING - images, video and audio supported. It's just HTML.",
                    "html":  `
                    <img src="media/its-working.gif">
                    <iframe width="560" height="315" src="https://www.youtube.com/embed/SlSylJRwtCk?si=Tby5n3LqZhzEVrbr" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
                    <br>
                    <audio controls>
                        <source src="media/its-working.mp3" type="audio/mpeg">
                    </audio>
                    <p>Hey alright.</p>
                    `,
                },
                // {
                //     "type": "app",
                //     "title": "Typing Test",
                //     "appName": "TypingTest",
                //     "config": {"timer":5, "minimum_wpm":0},
                // }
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