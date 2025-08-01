import * as vscode from 'vscode';
import { SecurityPatternDetector } from './security-detector';
import { FileWatcher } from './file-watcher';

let isEnabled = true;
let fileWatcher: FileWatcher | undefined;

export function activate(context: vscode.ExtensionContext) {
    console.log('VibeGuard extension is now active!');

    // Register commands
    const enableCommand = vscode.commands.registerCommand('vibe-guard.enable', () => {
        isEnabled = true;
        fileWatcher?.enable();
        vscode.window.showInformationMessage('VibeGuard enabled');
    });

    const disableCommand = vscode.commands.registerCommand('vibe-guard.disable', () => {
        isEnabled = false;
        fileWatcher?.disable();
        vscode.window.showInformationMessage('VibeGuard disabled');
    });

    context.subscriptions.push(enableCommand, disableCommand);

    // Initialize detector and file watcher
    const detector = new SecurityPatternDetector();
    fileWatcher = new FileWatcher(detector);

    // Start watching files
    if (isEnabled) {
        fileWatcher.start();
    }

    // Check .gitignore for .env on startup
    checkGitignoreForEnv();
}

export function deactivate() {
    fileWatcher?.dispose();
}

async function checkGitignoreForEnv() {
    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders) {
        return;
    }

    for (const folder of workspaceFolders) {
        const gitignorePath = vscode.Uri.joinPath(folder.uri, '.gitignore');

        try {
            const gitignoreContent = await vscode.workspace.fs.readFile(gitignorePath);
            const content = Buffer.from(gitignoreContent).toString('utf8');

            if (!content.includes('.env')) {
                vscode.window.showWarningMessage(
                    '🛡️ VibeGuard: .env file is not in .gitignore. Consider adding it to prevent committing secrets.',
                    'Add to .gitignore'
                ).then(selection => {
                    if (selection === 'Add to .gitignore') {
                        addEnvToGitignore(gitignorePath);
                    }
                });
            }
        } catch (error) {
            // .gitignore doesn't exist, suggest creating one
            vscode.window.showWarningMessage(
                '🛡️ VibeGuard: No .gitignore found. Consider creating one to prevent committing secrets.',
                'Create .gitignore'
            ).then(selection => {
                if (selection === 'Create .gitignore') {
                    createGitignoreWithEnv(gitignorePath);
                }
            });
        }
    }
}

async function addEnvToGitignore(gitignorePath: vscode.Uri) {
    try {
        const currentContent = await vscode.workspace.fs.readFile(gitignorePath);
        const content = Buffer.from(currentContent).toString('utf8');
        const newContent = content + '\n# Environment variables\n.env\n.env.local\n.env.*.local\n';

        await vscode.workspace.fs.writeFile(gitignorePath, Buffer.from(newContent, 'utf8'));
        vscode.window.showInformationMessage('✅ Added .env to .gitignore');
    } catch (error) {
        vscode.window.showErrorMessage('Failed to update .gitignore');
    }
}

async function createGitignoreWithEnv(gitignorePath: vscode.Uri) {
    const content = `# Dependencies
node_modules/

# Environment variables
.env
.env.local
.env.*.local

# Build outputs
dist/
build/
out/

# IDE
.vscode/
.idea/

# OS
.DS_Store
Thumbs.db
`;

    try {
        await vscode.workspace.fs.writeFile(gitignorePath, Buffer.from(content, 'utf8'));
        vscode.window.showInformationMessage('✅ Created .gitignore with .env protection');
    } catch (error) {
        vscode.window.showErrorMessage('Failed to create .gitignore');
    }
}