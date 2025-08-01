// Standalone test for security patterns (without VS Code dependency)

class TestSecurityDetector {
    constructor() {
        this.patterns = {
            // API Keys and Secrets
            apiKeys: [
                /(?:api[_-]?key|apikey|secret[_-]?key|access[_-]?token|auth[_-]?token|bearer[_-]?token)\s*[:=]\s*["']([a-zA-Z0-9_\-]{20,})["']/i,
                /(?:password|pwd|pass)\s*[:=]\s*["']([^"']{8,})["']/i,
                /(?:private[_-]?key|secret)\s*[:=]\s*["']([a-zA-Z0-9+/=]{40,})["']/i,
            ],
            
            // HTTP instead of HTTPS
            httpUrls: [
                /(?:fetch|axios|request|http\.get|http\.post)\s*\(\s*["']http:\/\/[^"']+["']/i,
                /url\s*[:=]\s*["']http:\/\/[^"']+["']/i,
            ],
            
            // CORS allowing all origins
            corsWildcard: [
                /Access-Control-Allow-Origin["']\s*:\s*["']\*["']/i,
                /cors\s*\(\s*\{\s*origin\s*:\s*["']\*["']/i,
                /\.header\s*\(\s*["']Access-Control-Allow-Origin["']\s*,\s*["']\*["']/i,
            ],
            
            // Environment variable exposure
            envExposure: [
                /console\.log\s*\(\s*process\.env/i,
                /alert\s*\(\s*process\.env/i,
                /document\.write\s*\(\s*process\.env/i,
            ]
        };
    }

    detectIssues(content) {
        const issues = [];
        const lines = content.split('\n');

        lines.forEach((line, index) => {
            // Check for API keys and secrets
            this.patterns.apiKeys.forEach(pattern => {
                if (pattern.test(line)) {
                    issues.push({
                        line: index + 1,
                        message: '🔑 Potential hardcoded API key or secret detected',
                        pattern: 'hardcoded-secret'
                    });
                }
            });

            // Check for HTTP URLs
            this.patterns.httpUrls.forEach(pattern => {
                if (pattern.test(line)) {
                    issues.push({
                        line: index + 1,
                        message: '🔒 HTTP URL detected',
                        pattern: 'http-url'
                    });
                }
            });

            // Check for CORS wildcard
            this.patterns.corsWildcard.forEach(pattern => {
                if (pattern.test(line)) {
                    issues.push({
                        line: index + 1,
                        message: '🌐 CORS policy allows all origins',
                        pattern: 'cors-wildcard'
                    });
                }
            });

            // Check for environment variable exposure
            this.patterns.envExposure.forEach(pattern => {
                if (pattern.test(line)) {
                    issues.push({
                        line: index + 1,
                        message: '🚨 Environment variables being exposed',
                        pattern: 'env-exposure'
                    });
                }
            });
        });

        return issues;
    }
}

// Test cases
const testCases = [
    {
        name: "Hardcoded API Key",
        code: 'const apiKey = "sk-1234567890abcdefghijklmnop";',
        shouldDetect: true
    },
    {
        name: "Hardcoded Password",
        code: 'const password = "mypassword123";',
        shouldDetect: true
    },
    {
        name: "HTTP URL in fetch",
        code: 'fetch("http://api.example.com/data");',
        shouldDetect: true
    },
    {
        name: "HTTP URL assignment",
        code: 'const url = "http://insecure-site.com";',
        shouldDetect: true
    },
    {
        name: "CORS Wildcard",
        code: 'app.use(cors({ origin: "*" }));',
        shouldDetect: true
    },
    {
        name: "CORS Header",
        code: 'res.header("Access-Control-Allow-Origin", "*");',
        shouldDetect: true
    },
    {
        name: "Environment Exposure",
        code: 'console.log(process.env);',
        shouldDetect: true
    },
    {
        name: "Safe API Key",
        code: 'const apiKey = process.env.API_KEY;',
        shouldDetect: false
    },
    {
        name: "Safe HTTPS URL",
        code: 'fetch("https://api.example.com/data");',
        shouldDetect: false
    },
    {
        name: "Safe CORS",
        code: 'app.use(cors({ origin: "https://mydomain.com" }));',
        shouldDetect: false
    }
];

console.log('🛡️ Testing VibeGuard Security Pattern Detection...\n');

const detector = new TestSecurityDetector();
let passed = 0;
let failed = 0;

testCases.forEach(testCase => {
    const issues = detector.detectIssues(testCase.code);
    const detected = issues.length > 0;
    
    const success = detected === testCase.shouldDetect;
    const status = success ? '✅ PASS' : '❌ FAIL';
    
    if (success) {
        passed++;
    } else {
        failed++;
    }
    
    console.log(`${status} ${testCase.name}: ${detected ? `Found ${issues.length} issue(s)` : 'No issues found'}`);
    
    if (detected && issues.length > 0) {
        console.log(`   └─ Line ${issues[0].line}: ${issues[0].message}`);
    }
});

console.log(`\n📊 Test Results: ${passed} passed, ${failed} failed`);
console.log('🎉 VibeGuard pattern testing complete!');