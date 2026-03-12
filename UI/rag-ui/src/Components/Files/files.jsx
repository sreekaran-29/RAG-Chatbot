import React, { useState, useEffect, useMemo } from "react";
import {
    DataGrid,
    GridPagination,
} from "@mui/x-data-grid";
import {
    TextField,
    Box,
    Button,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Slide,
    CircularProgress,
    IconButton,
    Typography,
} from "@mui/material";
import {
    Delete as DeleteIcon,
    Close as CloseIcon,
    Add as AddIcon,
} from "@mui/icons-material";
import { toast } from "react-toastify"; // Only import `toast`
import { getAllFiles, deleteFile,uploadDocument } from "../Services/ApiCalls";
import { IconShadow, Trashcan } from "../utilscomp";

// Slide transition
const Transition = React.forwardRef(function Transition(props, ref) {
    return <Slide direction="up" ref={ref} {...props} />;
});

const Files = () => {
    // Upload modal state
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [uploadFile, setUploadFile] = useState(null);
    const [uploading, setUploading] = useState(false);

    // Open upload modal
    const openUploadModal = () => {
        setShowUploadModal(true);
        setUploadFile(null);
    };
    const closeUploadModal = () => {
        if (!uploading) {
            setShowUploadModal(false);
            setUploadFile(null);
        }
    };
    
    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file && ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"].includes(file.type)) {
            setUploadFile(file);
        } else {
            setUploadFile(null);
            toast.error("Only PDF and DOCX files are allowed.");
        }
    };
    
    const handleUploadSubmit = async () => {
        if (!uploadFile) return;
        setUploading(true);
        try {
            const response = await uploadDocument(uploadFile);
            if (response.is_success) {
                toast.success("Document Uploaded Successfully");
                fetchFiles();
                setShowUploadModal(false);
                setUploadFile(null);
            }
            else {
                toast.error("Upload Failed. Please try again.");
            }
        } catch (error) {
            toast.error("Upload Failed. Please try again.");
        } finally {
            setUploading(false);
        }
    };
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [rows, setRows] = useState([]);
    const [search, setSearch] = useState("");
    const [columnVisibilityModel] = useState({ id: false, modified_name: false });

    
    const fetchFiles = async () => {
        try {
            const response = await getAllFiles();
            if (response.is_success) {
                setRows(response.data);
            } else {
                setRows([]);
                toast.error("Failed to load files", { toastId: "load-error" });
            }
        } catch (error) {
            console.error("Error fetching files:", error);
            setRows([]);
            toast.error("Network error", { toastId: "network-error" });
        }
    };

    useEffect(() => {
        fetchFiles();
    }, []);

    // Columns
    const baseColumns = [
        { field: "id", headerName: "ID", flex: 2 },
        { field: "modified_name", headerName: "Modified Name", flex: 2 },
        { field: "file_name", headerName: "File Name", flex: 2 },
        { field: "file_type", headerName: "File Type", flex: 1 },
        { field: "size", headerName: "Size (MB)", flex: 1 },
        { field: "created_by", headerName: "Created By", flex: 1 },
        { field: "created_at", headerName: "Created At", flex: 1 },
        {
            field: "action",
            headerName: "Action",
            flex: 0.6,
            sortable: false,
            filterable: false,
            renderCell: (params) => (
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        height: "100%",
                    }}
                >
                    <span
                        className="delete-icon-action"
                        style={{
                            cursor: "pointer",
                            borderRadius: "50%",
                            transition: "background 0.2s",
                            padding: "6px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                        onClick={() => openDeleteModal(params.row)}
                        title="Delete file"
                    >
                        <IconShadow color="#FF1F23" size={20}>
                            <Trashcan height={20} color="#FF1F23" />
                        </IconShadow>
                    </span>
                </div>
            ),
        },
    ];

    const columns = useMemo(() => baseColumns, []);

    // Search
    const filteredRows = rows.filter((row) =>
        Object.values(row)
            .join(" ")
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    // Pagination
    const CustomPagination = (props) => (
        <Box
            sx={{
                width: "100%",
                display: "flex",
                justifyContent: "flex-end",
                alignItems: "center",
                p: 1,
            }}
        >
            <GridPagination
                {...props}
                showFirstButton
                showLastButton
                sx={{
                    "& .MuiTablePagination-selectLabel, & .MuiTablePagination-select": {
                        display: "none",
                    },
                }}
            />
        </Box>
    );

    // Delete Modal
    const openDeleteModal = (row) => {
        setSelectedFile(row);
        setShowDeleteModal(true);
    };

    const closeDeleteModal = () => {
        if (!deleting) {
            setShowDeleteModal(false);
            setSelectedFile(null);
        }
    };

    const confirmDelete = async () => {
        if (!selectedFile || deleting) return;
        setDeleting(true);
        try {
            const response = await deleteFile(selectedFile.modified_name);
            if (response.is_success) {
                fetchFiles();
                toast.success(`Deleted Successfully`, {
                    toastId: `delete-${selectedFile.file_name}`,
                });
            } else {
                toast.error("Delete Failed. Please try again.", { toastId: "delete-failed" });
            }
        } catch (error) {
            console.error("Delete failed:", error);
            toast.error("Failed to delete file", { toastId: "delete-failed" });
        } finally {
            setDeleting(false);
            closeDeleteModal();
        }
    };

    // Keyboard support
    useEffect(() => {
        const handleKey = (e) => {
            if (!showDeleteModal) return;
            if (e.key === "Escape") closeDeleteModal();
            if (e.key === "Enter" && !deleting) confirmDelete();
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [showDeleteModal, deleting, selectedFile]);

    return (
        <>
            {/* Upload Modal */}
            <Dialog
                open={showUploadModal}
                onClose={closeUploadModal}
                maxWidth="xs"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
                        background: "#fff",
                        border: "2px solid rgb(38, 69, 98)",
                        overflow: "hidden",
                    },
                }}
            >
                <DialogTitle sx={{ m: 0, p: 2, pb: 1 }}>
                    <Typography variant="h6" sx={{ color: "rgb(38, 69, 98)", fontWeight: 700, letterSpacing: 1 }}>
                        <span style={{
                            background: "linear-gradient(90deg, rgb(38, 69, 98) 60%, #fff 100%)",
                            color: "#fff",
                            padding: "4px 16px",
                            borderRadius: "8px",
                            boxShadow: "0 2px 8px rgba(38,69,98,0.12)",
                            fontSize: "1.1em"
                        }}>Upload New File</span>
                    </Typography>
                </DialogTitle>
                <DialogContent dividers sx={{ p: 3 }}>
                    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
                        <Button
                            variant="contained"
                            component="label"
                            sx={{
                                background: "rgb(38, 69, 98)",
                                color: "#fff",
                                fontWeight: 600,
                                boxShadow: "0 2px 8px rgba(38,69,98,0.12)",
                                borderRadius: 2,
                                '&:hover': { background: "#d32f2f" },
                            }}
                        >
                            Choose PDF/DOCX
                            <input type="file" accept=".pdf,.docx" hidden onChange={handleFileChange} />
                        </Button>
                        {uploadFile && (
                            <Box sx={{ mt: 2, p: 2, background: "linear-gradient(90deg, #fff 0%, rgb(38, 69, 98) 100%)", color: "rgb(38, 69, 98)", borderRadius: 2, fontWeight: "bold", boxShadow: "0 1px 8px rgba(38,69,98,0.08)", fontSize: "1.08em", textAlign: "center" }}>
                                {uploadFile.name}
                            </Box>
                        )}
                    </Box>
                </DialogContent>
                <DialogActions sx={{ p: 2, justifyContent: "space-between" }}>
                    <Button
                        onClick={closeUploadModal}
                        disabled={uploading}
                        variant="outlined"
                        sx={{
                            borderColor: "rgb(38, 69, 98)",
                            color: "rgb(38, 69, 98)",
                            fontWeight: 600,
                            background: "#fff",
                            boxShadow: "0 1px 4px rgba(38,69,98,0.08)",
                            '&:hover': { background: "rgb(38, 69, 98)", color: "#fff" },
                        }}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleUploadSubmit}
                        disabled={!uploadFile || uploading}
                        variant="contained"
                        sx={{
                            background: "rgb(38, 69, 98)",
                            color: "#fff",
                            fontWeight: 600,
                            boxShadow: "0 2px 8px rgba(38,69,98,0.12)",
                            '&:hover': { background: "#d32f2f", color: "#fff" },
                        }}
                    >
                        {uploading ? "Uploading…" : "Submit"}
                    </Button>
                </DialogActions>
            </Dialog>
            <div
                className="px-2 py-3 mx-1 vh-100"
                style={{ backgroundColor: "whitesmoke" }}
            >
                {/* Delete Dialog */}
                <Dialog
                    open={showDeleteModal}
                    TransitionComponent={Transition}
                    keepMounted
                    onClose={closeDeleteModal}
                    maxWidth="sm"
                    fullWidth
                    PaperProps={{
                        sx: {
                            borderRadius: 3,
                            boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
                            background: "#fff",
                            border: "2px solid rgb(38, 69, 98)",
                            overflow: "hidden",
                        },
                    }}
                >
                    <DialogTitle sx={{ m: 0, p: 2, pb: 1 }}>
                        <IconButton
                            onClick={closeDeleteModal}
                            sx={{ position: "absolute", right: 8, top: 8, color: "rgb(38, 69, 98)" }}
                            disabled={deleting}
                        >
                            <CloseIcon />
                        </IconButton>
                        <Typography variant="h6" sx={{ color: "rgb(38, 69, 98)", fontWeight: 700, letterSpacing: 1 }}>
                            <span style={{
                                background: "linear-gradient(90deg, rgb(38, 69, 98) 60%, #fff 100%)",
                                color: "#fff",
                                padding: "4px 16px",
                                borderRadius: "8px",
                                boxShadow: "0 2px 8px rgba(38,69,98,0.12)",
                                fontSize: "1.1em"
                            }}>Confirm Delete</span>
                        </Typography>
                    </DialogTitle>

                    <DialogContent dividers sx={{ p: 3 }}>
                        <Typography gutterBottom sx={{ color: "rgb(38, 69, 98)", fontWeight: 500, fontSize: "1.05em" }}>
                            <span style={{ color: "#d32f2f", fontWeight: 700 }}>Warning:</span> Are you sure you want to <strong>permanently delete</strong> this file?
                        </Typography>
                        <Box
                            sx={{
                                mt: 2,
                                p: 2,
                                background: "linear-gradient(90deg, #fff 0%, rgb(38, 69, 98) 100%)",
                                color: "rgb(38, 69, 98)",
                                borderRadius: 2,
                                fontWeight: "bold",
                                wordBreak: "break-all",
                                boxShadow: "0 1px 8px rgba(38,69,98,0.08)",
                                fontSize: "1.08em"
                            }}
                        >
                            {selectedFile?.file_name}
                        </Box>
                    </DialogContent>

                    <DialogActions sx={{ p: 2, justifyContent: "space-between" }}>
                        <Button
                            onClick={closeDeleteModal}
                            disabled={deleting}
                            variant="outlined"
                            sx={{
                                borderColor: "rgb(38, 69, 98)",
                                color: "rgb(38, 69, 98)",
                                fontWeight: 600,
                                background: "#fff",
                                boxShadow: "0 1px 4px rgba(38,69,98,0.08)",
                                '&:hover': {
                                    background: "rgb(38, 69, 98)",
                                    color: "#fff",
                                },
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={confirmDelete}
                            disabled={deleting}
                            variant="contained"
                            sx={{
                                background: "rgb(38, 69, 98)",
                                color: "#fff",
                                fontWeight: 600,
                                boxShadow: "0 2px 8px rgba(38,69,98,0.12)",
                                '&:hover': {
                                    background: "#d32f2f",
                                    color: "#fff",
                                },
                            }}
                            startIcon={deleting ? <CircularProgress size={20} /> : <DeleteIcon />}
                        >
                            {deleting ? "Deleting…" : "Delete"}
                        </Button>
                    </DialogActions>
                </Dialog>

                {/* Main Card */}
                <Box
                    className="card rounded-2 border shadow-none w-100 p-3"
                    sx={{
                        height: "100%",
                        background: "#fff",
                        borderRadius: "12px",
                        boxShadow: "0 1px 4px rgba(0,0,0,0.03)",
                    }}
                >
                    <div className="d-flex flex-column flex-md-row justify-content-between align-items-center mb-3 gap-2">
                        <TextField
                            variant="outlined"
                            size="small"
                            placeholder="Search files..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            sx={{ minWidth: 240 }}
                        />
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            sx={{ backgroundColor: "rgb(38, 69, 98)", color: "#fff", fontWeight: 600 }}
                            onClick={openUploadModal}
                        >
                            Add New File
                        </Button>
                    </div>

                    <DataGrid
                        rows={filteredRows}
                        columns={columns}
                        columnVisibilityModel={columnVisibilityModel}
                        initialState={{ pagination: { paginationModel: { pageSize: 5 } } }}
                        pageSizeOptions={[5, 10, 20]}
                        disableRowSelectionOnClick
                        slots={{ pagination: CustomPagination }}
                        sx={{
                            height: "calc(100% - 68px)",
                            "& .MuiTablePagination-selectLabel, & .MuiTablePagination-select": {
                                display: "none !important",
                            },
                            "& .MuiTablePagination-displayedRows": { m: 0 },
                        }}
                    />
                </Box>
            </div>
        </>
    );
};

export default Files;