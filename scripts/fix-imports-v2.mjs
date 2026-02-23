import fs from 'fs';
import path from 'path';

const SRC_DIR = path.resolve(process.cwd(), 'src');

const MOVED_FILES = {
    // Canvas components
    'InfiniteCanvas': 'components/canvas/InfiniteCanvas',
    'CanvasItem': 'components/canvas/CanvasItem',
    'MiniMap': 'components/canvas/MiniMap',
    'ConnectionLine': 'components/canvas/ConnectionLine',
    'BaseNodeWrapper': 'components/canvas/BaseNodeWrapper',

    // Panel components
    'ChatPanel': 'components/panels/ChatPanel',
    'HistoryPanel': 'components/panels/HistoryPanel',
    'LibraryPanel': 'components/panels/LibraryPanel',
    'WorkflowPanel': 'components/panels/WorkflowPanel',

    // Modal components
    'ApiSettingsModal': 'components/modals/ApiSettingsModal',
    'AssetCreateModal': 'components/modals/AssetCreateModal',
    'CharacterCreateModal': 'components/modals/CharacterCreateModal',
    'NodeFullscreenOverlay': 'components/modals/NodeFullscreenOverlay',
    'NodeFullscreenOverlayEditors': 'components/modals/NodeFullscreenOverlayEditors',
    'NodeFullscreenOverlayWorkbenches': 'components/modals/NodeFullscreenOverlayWorkbenches',
    'SceneCreateModal': 'components/modals/SceneCreateModal',
    'WorkflowCreateModal': 'components/modals/WorkflowCreateModal',

    // Card components
    'AssetCard': 'components/cards/AssetCard',
    'CharacterCard': 'components/cards/CharacterCard',
    'HistoryCard': 'components/cards/HistoryCard',
    'SceneCard': 'components/cards/SceneCard',
    'WorkflowCard': 'components/cards/WorkflowCard',

    // Toolbar components
    'Toolbar': 'components/toolbars/Toolbar',
    'ContextToolbar': 'components/toolbars/ContextToolbar',
    'GroupToolbar': 'components/toolbars/GroupToolbar',
    'FloatingChatButton': 'components/toolbars/FloatingChatButton',
    'NodeMenu': 'components/toolbars/NodeMenu',
    'NodeContextMenu': 'components/toolbars/NodeContextMenu',

    // Canvas hooks
    'useInfiniteCanvas': 'hooks/canvas/useInfiniteCanvas',
    'useCanvasHistory': 'hooks/canvas/useCanvasHistory',
    'useCanvasPanels': 'hooks/canvas/useCanvasPanels',

    // Interaction hooks
    'useNodeTransformInteractions': 'hooks/interactions/useNodeTransformInteractions',
    'useConnectionInteractions': 'hooks/interactions/useConnectionInteractions',
    'useCanvasArrangeActions': 'hooks/interactions/useCanvasArrangeActions',
    'useSelectionBox': 'hooks/interactions/useSelectionBox',
    'useCanvasSelectionEdit': 'hooks/interactions/useCanvasSelectionEdit',
    'useCanvasContextMenuActions': 'hooks/interactions/useCanvasContextMenuActions',
    'useCanvasKeyboardShortcuts': 'hooks/interactions/useCanvasKeyboardShortcuts',

    // Library hooks
    'useLibraryManager': 'hooks/libraries/useLibraryManager',
    'useCharacterLibrary': 'hooks/libraries/useCharacterLibrary',
    'useSceneLibrary': 'hooks/libraries/useSceneLibrary',
    'useWorkflowLibrary': 'hooks/libraries/useWorkflowLibrary',
    'useLibraryAssetInjection': 'hooks/libraries/useLibraryAssetInjection',
    'useLibraryEditorBindings': 'hooks/libraries/useLibraryEditorBindings',
    'useCharacterInjection': 'hooks/libraries/useCharacterInjection',
    'useSceneInjection': 'hooks/libraries/useSceneInjection',
    'useAssetCreationFlow': 'hooks/libraries/useAssetCreationFlow',
    'useWorkflowModal': 'hooks/libraries/useWorkflowModal',
    'useMediaUploadToCanvas': 'hooks/libraries/useMediaUploadToCanvas',

    // Generation hooks
    'useChatLogic': 'hooks/generation/useChatLogic',
    'useGenerationHistory': 'hooks/generation/useGenerationHistory',
    'useRunGroup': 'hooks/generation/useRunGroup',
    'useFloatingComposerPlacement': 'hooks/generation/useFloatingComposerPlacement',
    'useContextToolbarActions': 'hooks/generation/useContextToolbarActions',

    // Canvas lib
    'connectionRules': 'lib/canvas/connectionRules',
    'connectionSync': 'lib/canvas/connectionSync',
    'portPosition': 'lib/canvas/portPosition',
    'mediaSizing': 'lib/canvas/mediaSizing',
    'alignmentGuideLabels': 'lib/canvas/alignmentGuideLabels',
    'canvasItemHelpers': 'lib/canvas/canvasItemHelpers',

    // Node lib
    'nodeDefaults': 'lib/nodes/nodeDefaults',
    'nodeExecutors': 'lib/nodes/nodeExecutors',
    'nodeMenuRules': 'lib/nodes/nodeMenuRules',
    'runGroup': 'lib/nodes/runGroup',

    // Library lib
    'assetsLibrary': 'lib/libraries/assetsLibrary',
    'characterLibrary': 'lib/libraries/characterLibrary',
    'sceneLibrary': 'lib/libraries/sceneLibrary',
    'workflowLibrary': 'lib/libraries/workflowLibrary',

    // Utils lib
    'imageUtils': 'lib/utils/imageUtils',
    'textUtils': 'lib/utils/textUtils',
    'fileReaders': 'lib/utils/fileReaders',
    'promptOptimizer': 'lib/utils/promptOptimizer',
    'itemMigrations': 'lib/utils/itemMigrations',
    'tableData': 'lib/utils/tableData',
    'videoGenSync': 'lib/utils/videoGenSync',
    'cycle': 'lib/utils/cycle',
};

// Map basename back to moved path
const basenameToMove = {};
for (const [key, val] of Object.entries(MOVED_FILES)) {
    basenameToMove[key] = val;
}

// Return whether a module can be resolved from an absolute directory
function moduleExists(absPath) {
    if (fs.existsSync(absPath)) return true;
    if (fs.existsSync(absPath + '.ts')) return true;
    if (fs.existsSync(absPath + '.tsx')) return true;
    if (fs.existsSync(absPath + '.css')) return true;
    if (fs.existsSync(path.join(absPath, 'index.ts'))) return true;
    if (fs.existsSync(path.join(absPath, 'index.tsx'))) return true;
    return false;
}

function computeOriginalPath(filePath) {
    // If file is inside a new subfolder, its original path was one level up.
    // E.g. src/components/canvas/MiniMap.tsx -> src/components/MiniMap.tsx
    const parsed = path.parse(filePath);
    const parts = filePath.split(path.sep);
    const srcIndex = parts.indexOf('src');

    if (srcIndex === -1) return filePath;

    const relToSrc = parts.slice(srcIndex + 1);

    if (relToSrc[0] === 'components' && relToSrc.length > 2) {
        // Exclude nodes, chat, common, icons which are original subdirectories
        const newDirs = ['canvas', 'panels', 'modals', 'cards', 'toolbars'];
        if (newDirs.includes(relToSrc[1])) {
            return path.join(SRC_DIR, 'components', relToSrc[relToSrc.length - 1]);
        }
    }

    if (relToSrc[0] === 'hooks' && relToSrc.length > 2) {
        const newDirs = ['canvas', 'interactions', 'libraries', 'generation'];
        if (newDirs.includes(relToSrc[1])) {
            return path.join(SRC_DIR, 'hooks', relToSrc[relToSrc.length - 1]);
        }
    }

    if (relToSrc[0] === 'lib' && relToSrc.length > 2) {
        const newDirs = ['canvas', 'nodes', 'libraries', 'utils'];
        if (newDirs.includes(relToSrc[1])) {
            return path.join(SRC_DIR, 'lib', relToSrc[relToSrc.length - 1]);
        }
    }

    return filePath;
}

function processDirectory(dirPath) {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);

        if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== '.next') {
            processDirectory(fullPath);
        } else if (entry.isFile() && /\.(tsx|ts)$/.test(entry.name)) {
            processFile(fullPath);
        }
    }
}

function processFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    let originalContent = content;

    const regexps = [
        /(import\s+[^'"]*?from\s+['"])(\.[^'"]+)(['"])/g,
        /(export\s+[^'"]*?from\s+['"])(\.[^'"]+)(['"])/g,
        /(import\s+['"])(\.[^'"]+)(['"])/g,
        /(import\([ '"])(\.[^'"]+)(['"]\))/g,
    ];

    for (const regex of regexps) {
        content = content.replace(regex, (match, p1, p2, p3) => {
            const rawImport = p2;

            // 1. Is it resolvable normally?
            const normalResolve = path.resolve(path.dirname(filePath), rawImport);
            if (moduleExists(normalResolve)) {
                return match;
            }

            // 2. Identify target using pseudo-original path.
            const originalFilePath = computeOriginalPath(filePath);
            const originalDir = path.dirname(originalFilePath);
            const legacyResolve = path.resolve(originalDir, rawImport);

            let targetPathInSrc = null;

            // Did the target move?
            const targetBasename = path.basename(legacyResolve); // e.g., 'MiniMap' or 'types'
            const parsedTarget = path.parse(legacyResolve);

            if (basenameToMove[parsedTarget.name]) {
                targetPathInSrc = basenameToMove[parsedTarget.name] + parsedTarget.ext; // re-append .css if any
                // Strip .css if the mapping didn't have it, but here all mappings are TS/TSX.
                // Wait, some mappings were .css! My moves didn't explicitly map .css. 
            }

            if (!targetPathInSrc) {
                // Determine what it actually pointed to.
                if (legacyResolve.startsWith(SRC_DIR)) {
                    targetPathInSrc = path.relative(SRC_DIR, legacyResolve);
                } else {
                    targetPathInSrc = path.relative(SRC_DIR, normalResolve);
                }
            }

            // Format to @/
            // Clean up backslashes and extensions for TS/TSX
            let cleanTargetPath = targetPathInSrc.split(path.sep).join('/');

            // Convert to alias
            return `${p1}@/${cleanTargetPath}${p3}`;
        });
    }

    if (content !== originalContent) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Updated imports in ${path.relative(process.cwd(), filePath)}`);
    }
}

processDirectory('./src');
