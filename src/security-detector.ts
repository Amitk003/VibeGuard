import * as vscode from 'vscode';

export interface SecurityIssue {
    line: number;
    message: string;
    severity: 'warning' | 'error';
    pattern: string;
}

export class SecurityPatternDetector {
    private readonly patterns = {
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

    detectIssues(content: string, fileName: string): SecurityIssue[] {
        const issues: SecurityIssue[] = [];
        const lines = content.split('\n');

        lines.forEach((line, index) => {
            // Check for API keys and secrets
            this.patterns.apiKeys.forEach(pattern => {
                if (pattern.test(line)) {
                    issues.push({
                        line: index + 1,
                        message: '🔑 Potential hardcoded API key or secret detected. Use environment variables instead.',
                        severity: 'error',
                        pattern: 'hardcoded-secret'
                    });
                }
            });

            // Check for HTTP URLs
            this.patterns.httpUrls.forEach(pattern => {
                if (pattern.test(line)) {
                    issues.push({
                        line: index + 1,
                        message: '🔒 HTTP URL detected. Consider using HTTPS for secure communication.',
                        severity: 'warning',
                        pattern: 'http-url'
                    });
                }
            });

            // Check for CORS wildcard
            this.patterns.corsWildcard.forEach(pattern => {
                if (pattern.test(line)) {
                    issues.push({
                        line: index + 1,
                        message: '🌐 CORS policy allows all origins (*). This can be a security risk in production.',
                        severity: 'warning',
                        pattern: 'cors-wildcard'
                    });
                }
            });

            // Check for environment variable exposure
            this.patterns.envExposure.forEach(pattern => {
                if (pattern.test(line)) {
                    issues.push({
                        line: index + 1,
                        message: '🚨 Environment variables being logged/exposed. This may leak sensitive information.',
                        severity: 'error',
                        pattern: 'env-exposure'
                    });
                }
            });
        });

        return issues;
    }

    showWarnings(issues: SecurityIssue[], fileName: string) {
        if (issues.length === 0) {
            return;
        }

        const errorCount = issues.filter(i => i.severity === 'error').length;
        const warningCount = issues.filter(i => i.severity === 'warning').length;

        let message = `🛡️ VibeGuard found `;
        if (errorCount > 0) {
            message += `${errorCount} security issue${errorCount > 1 ? 's' : ''}`;
        }
        if (warningCount > 0) {
            if (errorCount > 0) {
                message += ` and `;
            }
            message += `${warningCount} warning${warningCount > 1 ? 's' : ''}`;
        }
        message += ` in ${fileName}`;

        // Show the most severe issue first
        const mostSevere = issues.find(i => i.severity === 'error') || issues[0];
        
        vscode.window.showWarningMessage(
            `${message}: ${mostSevere.message}`,
            'Show All Issues',
            'Ignore'
        ).then(selection => {
            if (selection === 'Show All Issues') {
                this.showAllIssues(issues, fileName);
            }
        });
    }

    private showAllIssues(issues: SecurityIssue[], fileName: string) {
        const issueList = issues.map(issue => 
            `Line ${issue.line}: ${issue.message}`
        ).join('\n');

        vscode.window.showInformationMessage(
            `Security Issues in ${fileName}:\n\n${issueList}`,
            { modal: true }
        );
    }
}