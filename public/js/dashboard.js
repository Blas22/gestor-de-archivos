// Verificar autenticación y mostrar el nombre de usuario
async function checkAuth() {
    try {
        const response = await fetch('/api/users/check-auth');
        if (response.ok) {
            const data = await response.json();
            document.getElementById('username').textContent = data.user.username;
        } else {
            // Si no está autenticado, redirigir al login
            window.location.href = '/login.html';
        }
    } catch (error) {
        console.error('Error checking auth:', error);
        window.location.href = '/login.html';
    }
}

// Manejar la subida de archivos
const uploadForm = document.getElementById('uploadForm');
if (uploadForm) {
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);

        try {
            const response = await fetch('/api/files/upload', {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                alert('Archivo subido con éxito!');
                e.target.reset(); // Limpiar el formulario
                loadUserFiles(); // Recargar la lista de archivos
                document.getElementById('fileName').textContent = 'Haz click o arrastra un archivo aquí';
            } else {
                const error = await response.json();
                alert('Error: ' + (error.message || 'Error al subir'));
            }
        } catch (error) {
            console.error('Error uploading file:', error);
            alert('Error al subir el archivo');
        }
    });

    // Setup drag & drop and click-to-open
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const fileName = document.getElementById('fileName');

    if (dropZone && fileInput && fileName) {
        dropZone.addEventListener('click', () => fileInput.click());

        fileInput.addEventListener('change', () => {
            if (fileInput.files.length > 0) fileName.textContent = fileInput.files[0].name;
        });

        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.style.borderColor = '#e94560';
        });

        dropZone.addEventListener('dragleave', (e) => {
            e.preventDefault();
            dropZone.style.borderColor = '#535f7f';
        });

        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.style.borderColor = '#535f7f';
            const dt = e.dataTransfer;
            if (dt && dt.files && dt.files.length > 0) {
                fileInput.files = dt.files; // asigna archivos al input
                fileName.textContent = dt.files[0].name;
            }
        });
    }
} else {
    console.warn('uploadForm no encontrado en la página; no se activó la subida de archivos por JS');
}

// Cargar y mostrar los archivos del usuario
async function loadUserFiles() {
    try {
        // get search/pagination params from UI
        const searchInput = document.getElementById('searchInput');
        const perPageSelect = document.getElementById('perPageSelect');
        const page = window.currentPage || 1;
        const q = searchInput ? searchInput.value : '';
        const perPage = perPageSelect ? perPageSelect.value : 10;

        const url = new URL('/api/files', window.location.origin);
        url.searchParams.set('page', page);
        url.searchParams.set('perPage', perPage);
        if (q) url.searchParams.set('q', q);

        const response = await fetch(url.toString());
        if (response.ok) {
            const payload = await response.json();
            const files = payload.files || [];
            const total = payload.total || 0;
            const totalPages = payload.totalPages || 1;

            const fileList = document.getElementById('fileList');
            fileList.innerHTML = '';

            if (files.length === 0) {
                fileList.innerHTML = '<li>No tienes archivos subidos</li>';
            } else {
                files.forEach(file => {
                    const li = document.createElement('li');
                    const nameSpan = document.createElement('span');
                    nameSpan.textContent = file.original_name;
                    nameSpan.style.marginRight = '12px';

                    // Actions menu (ellipsis)
                    const actionsWrap = document.createElement('div');
                    actionsWrap.className = 'file-actions';
                    const menuBtn = document.createElement('button');
                    menuBtn.className = 'menu-button';
                    menuBtn.textContent = '⋯';

                    const menu = document.createElement('div');
                    menu.className = 'file-menu';

                    const openBtn = document.createElement('button');
                    openBtn.textContent = 'Abrir';
                    openBtn.addEventListener('click', (e) => { e.preventDefault(); openPreview(file.id, file.original_name); menu.classList.remove('open'); });

                    const dlBtn = document.createElement('button');
                    dlBtn.textContent = 'Descargar';
                    dlBtn.addEventListener('click', (e) => { e.preventDefault(); window.open(`/api/files/${file.id}/download`, '_blank'); menu.classList.remove('open'); });

                    const delBtn = document.createElement('button');
                    delBtn.textContent = 'Eliminar';
                    delBtn.addEventListener('click', async (e) => {
                        e.preventDefault();
                        if (!confirm('¿Eliminar este archivo?')) return;
                        try {
                            const resp = await fetch(`/api/files/${file.id}`, { method: 'DELETE' });
                            if (resp.ok) {
                                loadUserFiles();
                            } else {
                                const err = await resp.json();
                                alert('Error: ' + (err.message || 'No se pudo eliminar'));
                            }
                        } catch (error) {
                            console.error('Error deleting file:', error);
                            alert('Error al eliminar');
                        } finally {
                            menu.classList.remove('open');
                        }
                    });

                    menu.appendChild(openBtn);
                    menu.appendChild(dlBtn);
                    menu.appendChild(delBtn);

                    menuBtn.addEventListener('click', (ev) => {
                        ev.stopPropagation();
                        // Close any other open menus
                        document.querySelectorAll('.file-menu.open').forEach(m => m.classList.remove('open'));
                        menu.classList.toggle('open');
                    });

                    actionsWrap.appendChild(menuBtn);
                    actionsWrap.appendChild(menu);

                    li.appendChild(nameSpan);
                    li.appendChild(actionsWrap);
                    fileList.appendChild(li);
                });
            }

            renderPagination(totalPages, payload.page || 1);
        } else {
            console.error('Error loading files');
        }
    } catch (error) {
        console.error('Error loading files:', error);
    }
}

// Pagination renderer
function renderPagination(totalPages, current) {
    const pagination = document.getElementById('pagination');
    if (!pagination) return;
    pagination.innerHTML = '';
    window.currentPage = current || 1;

    const prev = document.createElement('button');
    prev.textContent = '<';
    prev.disabled = window.currentPage <= 1;
    prev.addEventListener('click', () => { window.currentPage = Math.max(1, window.currentPage - 1); loadUserFiles(); });
    pagination.appendChild(prev);

    const info = document.createElement('span');
    info.textContent = `Página ${window.currentPage} de ${totalPages}`;
    info.style.margin = '0 8px';
    pagination.appendChild(info);

    const next = document.createElement('button');
    next.textContent = '>';
    next.disabled = window.currentPage >= totalPages;
    next.addEventListener('click', () => { window.currentPage = Math.min(totalPages, window.currentPage + 1); loadUserFiles(); });
    pagination.appendChild(next);
}

// Preview modal logic
function openPreview(id, title) {
    const modal = document.getElementById('previewModal');
    const content = document.getElementById('previewContent');
    const previewTitle = document.getElementById('previewTitle');
    if (!modal || !content) return;
    previewTitle.textContent = title;
    content.innerHTML = '<p>Cargando...</p>';
    modal.style.display = 'flex';

    // Fetch file metadata? We attempt to load the file URL directly
    const url = `/api/files/${id}/view`;
    // Try to determine type by extension
    const ext = (title.split('.').pop() || '').toLowerCase();
    if (['png','jpg','jpeg','gif','webp','bmp'].includes(ext)) {
        const img = document.createElement('img');
        img.src = url;
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
        content.innerHTML = '';
        content.appendChild(img);
    } else if (['pdf'].includes(ext)) {
        const iframe = document.createElement('iframe');
        iframe.src = url;
        iframe.style.width = '100%';
        iframe.style.height = '70vh';
        iframe.style.border = 'none';
        content.innerHTML = '';
        content.appendChild(iframe);
    } else {
        // Other files: show download link
        content.innerHTML = '';
        const a = document.createElement('a');
        a.href = `/api/files/${id}/download`;
        a.textContent = 'Descargar archivo';
        a.style.color = '#e94560';
        content.appendChild(a);
    }
}

document.addEventListener('click', (e) => {
    // close preview
    if (e.target && e.target.id === 'previewClose') {
        const modal = document.getElementById('previewModal');
        if (modal) modal.style.display = 'none';
    }
    // close any open file menus if clicked outside
    if (!e.target.closest || !e.target.closest('.file-actions')) {
        document.querySelectorAll('.file-menu.open').forEach(m => m.classList.remove('open'));
    }
});

// Ejecutar cuando la página carga
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadUserFiles();
});

// Wire search input and per-page select to reload results
function debounce(fn, wait) {
    let t;
    return function (...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), wait);
    };
}

document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchInput');
    const perPageSelect = document.getElementById('perPageSelect');
    if (searchInput) {
        // Trigger search on Enter
        searchInput.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') {
                window.currentPage = 1;
                loadUserFiles();
            }
        });
        // Optional: live search after 400ms of inactivity
        const live = debounce(() => { window.currentPage = 1; loadUserFiles(); }, 400);
        searchInput.addEventListener('input', live);
    }
    if (perPageSelect) {
        perPageSelect.addEventListener('change', () => { window.currentPage = 1; loadUserFiles(); });
    }
});