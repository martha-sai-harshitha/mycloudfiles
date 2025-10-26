document.addEventListener('DOMContentLoaded', () => {
    // --- DOM Elements ---
    const fileGrid = document.getElementById('fileGrid');
    const breadcrumb = document.getElementById('breadcrumb');
    
    // Buttons
    const uploadBtn = document.getElementById('uploadBtn');
    const addFolderBtn = document.getElementById('addFolderBtn');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

    // Modals
    const uploadFileModal = document.getElementById('uploadFileModal');
    const addFolderModal = document.getElementById('addFolderModal');
    const confirmDeleteModal = document.getElementById('confirmDeleteModal');

    // Forms
    const uploadFileForm = document.getElementById('uploadFileForm');
    const addFolderForm = document.getElementById('addFolderForm');
    
    // Inputs
    const fileUploadInput = document.getElementById('fileUploadInput');
    const folderNameInput = document.getElementById('folderNameInput');
    const itemNameToDeleteSpan = document.getElementById('itemNameToDelete');
    
    // --- State ---
    let allFiles = []; // This will hold our entire file system
    let itemToDeleteId = null;
    let currentFolderId = null; // null represents the root directory

    // --- Utility Functions ---

    // Provides initial data if localStorage is empty
    const getInitialData = () => [
        { id: 1, parentId: null, name: 'Project Documents', type: 'folder' },
        { id: 2, parentId: null, name: 'design-mockup.png', type: 'file', fileType: 'image', content: null },
        { id: 3, parentId: 1, name: 'final-report.pdf', type: 'file', fileType: 'pdf', content: null },
        { id: 4, parentId: 1, name: 'Internal Memos', type: 'folder' },
        { id: 5, parentId: 4, name: 'memo-q1.pdf', type: 'file', fileType: 'pdf', content: null },
    ];

    // Load all files from localStorage
    const loadFiles = () => {
        const storedFiles = localStorage.getItem('myCloudFiles');
        allFiles = storedFiles ? JSON.parse(storedFiles) : getInitialData();
        if (!localStorage.getItem('myCloudFiles')) {
            saveFiles(); // Save initial data if it's the first time
        }
    };

    // Save all files to localStorage
    const saveFiles = () => {
        localStorage.setItem('myCloudFiles', JSON.stringify(allFiles));
    };
    
    // Get file type from filename extension
    const getFileTypeFromExtension = (filename) => {
        const extension = filename.split('.').pop().toLowerCase();
        if (['jpg', 'jpeg', 'png', 'gif', 'svg'].includes(extension)) return 'image';
        if (['pdf'].includes(extension)) return 'pdf';
        if (['doc', 'docx'].includes(extension)) return 'doc';
        if (['mp4', 'mov', 'avi'].includes(extension)) return 'video';
        if (['zip', 'rar', '7z'].includes(extension)) return 'archive';
        return 'unknown';
    };

    // Get the Font Awesome icon class for a file item
    const getIconClass = (item) => {
        if (item.type === 'folder') return 'fas fa-folder folder';
        switch (item.fileType) {
            case 'pdf': return 'fas fa-file-pdf pdf';
            case 'image': return 'fas fa-file-image image';
            case 'doc': return 'fas fa-file-word doc';
            case 'video': return 'fas fa-file-video video';
            case 'archive': return 'fas fa-file-archive archive';
            default: return 'fas fa-file unknown';
        }
    };

    // Show a modal by adding the 'visible' class
    const showModal = (modal) => modal.classList.add('visible');
    
    // Hide a modal by removing the 'visible' class
    const hideModal = (modal) => modal.classList.remove('visible');

    // --- Core Rendering Functions ---

    // This is the main function that updates the UI
    const render = () => {
        renderBreadcrumb();
        renderFiles();
    };

    // Renders the breadcrumb navigation
    const renderBreadcrumb = () => {
        breadcrumb.innerHTML = '';
        const path = getPath(currentFolderId);
        
        path.forEach((folder, index) => {
            const isLast = index === path.length - 1;
            const item = document.createElement('a');
            item.textContent = folder.name;
            item.className = `breadcrumb-item ${isLast ? 'active' : ''}`;
            if (!isLast) {
                item.href = '#';
                item.dataset.id = folder.id;
            }
            breadcrumb.appendChild(item);

            if (!isLast) {
                const separator = document.createElement('span');
                separator.className = 'breadcrumb-separator';
                separator.textContent = '>';
                breadcrumb.appendChild(separator);
            }
        });
    };

    // Gets the full path to a folder (for breadcrumbs)
    const getPath = (folderId) => {
        const path = [{ name: 'My Files', id: null }]; // Start with root
        if (folderId === null) return path;

        let current = allFiles.find(f => f.id === folderId);
        const ancestry = [];
        while (current) {
            ancestry.unshift(current); // Add to beginning
            current = allFiles.find(f => f.id === current.parentId);
        }
        return [...path, ...ancestry];
    };

    // Renders the grid of files and folders
    const renderFiles = () => {
        fileGrid.innerHTML = '';
        const itemsInCurrentFolder = allFiles.filter(f => f.parentId === currentFolderId);

        if (itemsInCurrentFolder.length === 0) {
            fileGrid.innerHTML = '<p class="empty-message">This folder is empty.</p>';
            return;
        }

        // Sort to show folders first, then by name
        itemsInCurrentFolder.sort((a, b) => {
            if (a.type === 'folder' && b.type !== 'folder') return -1;
            if (a.type !== 'folder' && b.type === 'folder') return 1;
            return a.name.localeCompare(b.name);
        });

        itemsInCurrentFolder.forEach(item => {
            const iconClass = getIconClass(item);
            const fileElement = document.createElement('div');
            fileElement.className = 'file-item';
            fileElement.dataset.id = item.id;
            fileElement.innerHTML = `
                <i class="fas fa-trash delete-icon" data-id="${item.id}" title="Delete"></i>
                <i class="file-icon ${iconClass}"></i>
                <span class="file-name">${item.name}</span>
            `;
            fileGrid.appendChild(fileElement);
        });
    };

    // --- Event Listeners ---

    // Open Modals
    uploadBtn.addEventListener('click', () => {
        uploadFileForm.reset();
        showModal(uploadFileModal);
    });

    addFolderBtn.addEventListener('click', () => {
        addFolderForm.reset();
        showModal(addFolderModal);
    });

    // Close Modals
    document.querySelectorAll('[data-close]').forEach(btn => {
        btn.addEventListener('click', () => hideModal(btn.closest('.modal-overlay')));
    });

    // Handle File Upload
    uploadFileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const file = fileUploadInput.files[0];
        if (!file) return;

        // Check file size (5MB limit for localStorage demo)
        if (file.size > 5 * 1024 * 1024) {
            alert('File is too large! Maximum size is 5MB for this demo.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const newItem = {
                id: Date.now(),
                parentId: currentFolderId,
                name: file.name,
                type: 'file',
                fileType: getFileTypeFromExtension(file.name),
                content: event.target.result // Base64 content
            };
            allFiles.push(newItem);
            saveFiles();
            render();
            hideModal(uploadFileModal);
        };
        reader.readAsDataURL(file); // Read as Base64 string
    });
    
    // Handle Folder Creation
    addFolderForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const folderName = folderNameInput.value.trim();
        if(!folderName) return;

        const newFolder = {
            id: Date.now(),
            parentId: currentFolderId,
            name: folderName,
            type: 'folder'
        };
        allFiles.push(newFolder);
        saveFiles();
        render();
        hideModal(addFolderModal);
    });

    // Handle Clicks in the File Grid (Navigation, Delete)
    fileGrid.addEventListener('click', (e) => {
        const target = e.target;
        const fileItemElement = target.closest('.file-item');

        // Check if delete icon was clicked
        if (target.classList.contains('delete-icon')) {
            const id = parseInt(target.dataset.id);
            const item = allFiles.find(f => f.id === id);
            if (item) {
                itemToDeleteId = id;
                itemNameToDeleteSpan.textContent = item.name;
                showModal(confirmDeleteModal);
            }
        } 
        // Check if a file item was clicked
        else if (fileItemElement) {
            const id = parseInt(fileItemElement.dataset.id);
            const item = allFiles.find(f => f.id === id);
            
            if (item.type === 'folder') {
                // Navigate into folder
                currentFolderId = id;
                render();
            } else {
                // Download file
                downloadFile(item);
            }
        }
    });
    
    // Handle Breadcrumb Navigation
    breadcrumb.addEventListener('click', (e) => {
        e.preventDefault();
        if(e.target.classList.contains('breadcrumb-item')) {
            const idStr = e.target.dataset.id;
            // Convert 'null' string to null, or string to number
            currentFolderId = idStr ? parseInt(idStr) : null;
            render();
        }
    });

    // Handle Delete Confirmation
    confirmDeleteBtn.addEventListener('click', () => {
        if (itemToDeleteId !== null) {
            // Get all IDs to delete (folder and its contents)
            const idsToDelete = getAllIdsToDelete(itemToDeleteId);
            // Filter out all items that are marked for deletion
            allFiles = allFiles.filter(f => !idsToDelete.includes(f.id));
            
            saveFiles();
            render();
            hideModal(confirmDeleteModal);
            itemToDeleteId = null;
        }
    });
    
    // Recursively find all child IDs to delete a folder and its contents
    const getAllIdsToDelete = (parentId) => {
        let ids = [parentId];
        const children = allFiles.filter(f => f.parentId === parentId);
        
        children.forEach(child => {
            if (child.type === 'folder') {
                ids = ids.concat(getAllIdsToDelete(child.id));
            } else {
                ids.push(child.id);
            }
        });
        return ids;
    };

    // Handle File Download
    const downloadFile = (fileItem) => {
        if (fileItem.content) {
            // File has content (was uploaded), download it
            const element = document.createElement('a');
            element.setAttribute('href', fileItem.content);
            element.setAttribute('download', fileItem.name);
            document.body.appendChild(element);
            element.click();
            document.body.removeChild(element);
        } else {
            // Mock file (no content), alert user
            alert(`This is a mock file named "${fileItem.name}" and has no content to download.`);
        }
    };

    // --- Initial Application Load ---
    loadFiles(); // Load data from localStorage
    render();    // Render the UI
});

