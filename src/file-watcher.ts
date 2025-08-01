import * as vscode from 'vscode';
import { SecurityPatternDetector } from './security-detector';

export class FileWatcher {
    private watchers: vscode.FileSystemWatcher[] = [];
    private isEnabled = true;
    private readonly supportedExtensions = ['.js', '.ts', '.jsx', '.tsx', '.py', '.env'];
    private lastCheckTime = new Map<string, number>();
    private readonly CHECK_THROTTLE_MS = 1000; // 1 second throttle

    constructor(private detector: SecurityPatternDetector) {}

    start() {
        this.setupWatchers();
        this.scanOpenDocuments();
    }

    enable() {
        this.isEnabled = true;
    }

    disable() {
        this.isEnabled = false;
    }

    dispose() {
        this.watchers.forEach(watcher => watcher.dispose());
        this.watchers = [];
    }

    private setupWatchers() {
        // Watch for file changes
        const patterns = this.supportedExtensions.map(ext => `**/*${ext}`);
        
        patterns.forEach(pattern => {
            const watcher = vscode.workspace.createFileSystemWatcher(pattern);
            
            watcher.onDidChange(uri => {
                if (this.isEnabled) {
                    this.checkFile(uri);
                }
            });

            watcher.onDidCreate(uri => {
                if (this.isEnabled) {
                    this.checkFile(uri);
                }
            });

            this.watchers.push(watcher);
        });

        // Watch for active editor changes
        vscode.window.onDidChangeActiveTextEditor(editor => {
            if (this.isEnabled && editor) {
                this.checkDocument(editor.document);
            }
        });

        // Watch for document changes
        vscode.workspace.onDidChangeTextDocument(event => {
            if (this.isEnabled) {
                this.checkDocument(event.document);
            }
        });
    }

    private scanOpenDocuments() {
        vscode.workspace.textDocuments.forEach(document => {
            if (this.isSupportedFile(document.fileName)) {
                this.checkDocument(document);
            }
        });
    }

    private async checkFile(uri: vscode.Uri) {
        try {
            const document = await vscode.workspace.openTextDocument(uri);
            this.checkDocument(document);
        } catch (error) {
            console.error('Error reading file:', error);
        }
    }

    private checkDocument(document: vscode.TextDocument) {
        if (!this.isSupportedFile(document.fileName)) {
            return;
        }

        // Throttle checks to prevent spam
        const now = Date.now();
        const lastCheck = this.lastCheckTime.get(document.fileName) || 0;
        if (now - lastCheck < this.CHECK_THROTTLE_MS) {
            return;
        }
        this.lastCheckTime.set(document.fileName, now);

        try {
            const content = document.getText();
            const fileName = document.fileName.split(/[/\\]/).pop() || document.fileName;
            
            const issues = this.detector.detectIssues(content, fileName);
            
            if (issues.length > 0) {
                this.detector.showWarnings(issues, fileName);
            }
        } catch (error) {
            console.error('VibeGuard: Error checking document:', error);
        }
    }

    private isSupportedFile(fileName: string): boolean {
        return this.supportedExtensions.some(ext => fileName.endsWith(ext));
    }
}