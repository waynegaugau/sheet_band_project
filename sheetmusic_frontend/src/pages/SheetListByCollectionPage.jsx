import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Container, ListGroup, Form, InputGroup, Pagination, Alert, Modal, Button } from 'react-bootstrap';
import './SheetListByCollectionPage.css';
import { MdPlaylistAdd } from 'react-icons/md';
import AuthContext from '../context/AuthContext';


const SheetListByCollectionPage = () => {
    const { collectionId } = useParams();
    const [sheets, setSheets] = useState([]);
    const [collectionName, setCollectionName] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [currentSearchTerm, setCurrentSearchTerm] = useState('');
    const [apiNextPage, setApiNextPage] = useState(null);
    const [apiPrevPage, setApiPrevPage] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [userSetlists, setUserSetlists] = useState([]);
    const [selectedSetlistId, setSelectedSetlistId] = useState('');
    const [newSetlistName, setNewSetlistName] = useState('');
    const [addingSheetId, setAddingSheetId] = useState(null);

    const navigate = useNavigate();
    const { user, authTokens } = useContext(AuthContext);

    const handleCloseModal = () => {
        setShowModal(false);
        setSelectedSetlistId('');
        setNewSetlistName('');
        setAddingSheetId(null);
    };

    const fetchUserSetlists = async () => {
        try {
            const response = await axios.get('/api/v1/setlists/', {
                headers: { 'Authorization': `Bearer ${authTokens.access}` }
            });
            setUserSetlists(response.data.results || []);
        } catch (err) {
            alert('Không thể tải danh sách setlist của bạn. Vui lòng thử lại.');
        }
    };

    const handleOpenModal = (sheetId) => {
        if (!user || !authTokens) {
            alert('Vui lòng đăng nhập để thêm bài hát vào setlist.');
            navigate('/login');
            return;
        }
        setAddingSheetId(sheetId);
        setShowModal(true);
        fetchUserSetlists(); // Lấy danh sách setlist khi modal mở
    };

    const handleAddToExistingSetlist = async () => {
        if (!selectedSetlistId) {
            alert('Vui lòng chọn một setlist.');
            return;
        }
        try {
            const sheetVersionResponse = await axios.post(
                '/api/v1/sheet-versions/create-from-original/',
                { original_sheet_id: addingSheetId, transpose_steps: 0 },
                { headers: { 'Authorization': `Bearer ${authTokens.access}` } }
            );
            const sheetVersionId = sheetVersionResponse.data.id;

            await axios.post(
                '/api/v1/setlist-items/',
                { setlist_id: selectedSetlistId, sheet_version_id: sheetVersionId },
                { headers: { 'Authorization': `Bearer ${authTokens.access}` } }
            );
            alert('Đã thêm bài hát vào setlist thành công!');
            handleCloseModal();
        } catch (error) {
            alert('Không thể thêm bài hát vào setlist. Vui lòng thử lại.');
        }
    };

    const handleCreateNewSetlist = async () => {
        if (!newSetlistName.trim()) {
            alert('Vui lòng nhập tên cho setlist mới.');
            return;
        }

        try {
            // Tạo setlist mới
            const setlistResponse = await axios.post(
                '/api/v1/setlists/',
                { name: newSetlistName, description: '' },
                { headers: { 'Authorization': `Bearer ${authTokens.access}` } }
            );
            const newSetlistId = setlistResponse.data.id;

            // Tạo phiên bản sheet
            const sheetVersionResponse = await axios.post(
                '/api/v1/sheet-versions/create-from-original/',
                { original_sheet_id: addingSheetId, transpose_steps: 0 },
                { headers: { 'Authorization': `Bearer ${authTokens.access}` } }
            );
            const sheetVersionId = sheetVersionResponse.data.id;

            // Thêm vào setlist item
            await axios.post(
                '/api/v1/setlist-items/',
                { setlist_id: newSetlistId, sheet_version_id: sheetVersionId },
                { headers: { 'Authorization': `Bearer ${authTokens.access}` } }
            );
            alert(`Đã tạo setlist mới và thêm bài hát thành công!`);
            handleCloseModal();
        } catch (err) {
            alert('Không thể tạo setlist mới. Vui lòng thử lại.');
        }
    };



    useEffect(() => {
        const fetchSheets = async (term, page) => {
            setLoading(true);
            try {
                let apiUrl = `/api/v1/sheets/?collections__collection__id=${collectionId}&ordering=collections__number&page=${page}`;

                const isNumber = /^\d+$/.test(term.trim());

                if (isNumber) {
                    apiUrl += `&collections__number=${parseInt(term)}`;
                } else if (term.trim() !== '') {
                    apiUrl += `&search=${term}`;
                }

                const response = await axios.get(apiUrl);

                setSheets(response.data.results);
                setTotalPages(Math.ceil(response.data.count / 50));
                setApiNextPage(response.data.next);
                setApiPrevPage(response.data.previous);

                if (response.data.results.length > 0) {
                    setCollectionName(response.data.results[0].collections[0].collection.name);
                } else if (collectionId) {
                    const collectionResponse = await axios.get(`/api/v1/collections/${collectionId}/`);
                    setCollectionName(collectionResponse.data.name);
                }
            } catch (err) {
                setError('Không thể tải danh sách sheet nhạc.');
            } finally {
                setLoading(false);
            }
        };
        fetchSheets(currentSearchTerm, currentPage);
    }, [collectionId, currentSearchTerm, currentPage]);

    const handleSearchChange = (e) => {
        setSearchTerm(e.target.value.toUpperCase());
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            setCurrentSearchTerm(searchTerm);
            setCurrentPage(1); // Reset trang về 1 khi tìm kiếm mới
        }
    };


    const renderPaginationItems = () => {
        let items = [];
        const maxPagesToShow = 5;
        const startPage = Math.max(1, currentPage - Math.floor(maxPagesToShow / 2));
        const endPage = Math.min(totalPages, startPage + maxPagesToShow - 1);

        items.push(<Pagination.First key="first" onClick={() => setCurrentPage(1)} disabled={currentPage === 1} />);
        items.push(<Pagination.Prev key="prev" onClick={() => setCurrentPage(currentPage - 1)} disabled={apiPrevPage === null} />);

        // Hiển thị nút trang đầu (1)
        if (startPage > 1) {
            items.push(<Pagination.Item key={1} onClick={() => setCurrentPage(1)}>{1}</Pagination.Item>);
        }

        // Dấu "..." nếu cần
        if (startPage > 2) {
            items.push(<Pagination.Ellipsis key="start-ellipsis" />);
        }

        // Các nút số ở giữa
        for (let number = startPage; number <= endPage; number++) {
            items.push(
                <Pagination.Item key={number} active={number === currentPage} onClick={() => setCurrentPage(number)}>
                    {number}
                </Pagination.Item>
            );
        }

        // Dấu "..." nếu cần
        if (endPage < totalPages - 1) {
            items.push(<Pagination.Ellipsis key="end-ellipsis" />);
        }

        // Hiển thị nút trang cuối
        if (endPage < totalPages) {
            items.push(<Pagination.Item key={totalPages} onClick={() => setCurrentPage(totalPages)}>{totalPages}</Pagination.Item>);
        }

        items.push(<Pagination.Next key="next" onClick={() => setCurrentPage(currentPage + 1)} disabled={apiNextPage === null} />);
        items.push(<Pagination.Last key="last" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} />);

        return items;
    };


    return (

        <Container className="my-4">
            <h1 className="mb-4">{collectionName}</h1>
            <InputGroup className="mb-3">
                <Form.Control
                    placeholder="Tìm kiếm theo tên hoặc số bài..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    onKeyDown={handleKeyDown}
                />
            </InputGroup>

            {loading ? (
                <p>Đang tải...</p>
            ) : error ? (
                <Alert variant="danger">{error}</Alert>
            ) : sheets.length === 0 && currentSearchTerm !== '' ? (
                <Alert variant="info">Không tìm thấy bài hát nào cho '{currentSearchTerm}'.</Alert>
            ) : sheets.length === 0 && currentSearchTerm === '' ? (
                <Alert variant="info">Không có bài hát nào trong bộ sưu tập này.</Alert>
            ) : (
                <>
                    <ListGroup>
                        {sheets.map((sheet) => (
                            <ListGroup.Item key={sheet.id} className="sheet-list-item d-flex justify-content-between align-items-center">
                                <div className="d-flex align-items-center">
                                    {sheet.collections && sheet.collections.length > 0 && (
                                        <span className="sheet-number me-3">
                                            {String(sheet.collections[0].number).padStart(3, '0')}
                                        </span>
                                    )}
                                    <div className="sheet-info">
                                        <Link to={`/sheets/${sheet.id}`} className="sheet-title">
                                            {sheet.title}
                                        </Link>
                                        <div className="sheet-metadata">
                                            <span className="text-muted">{sheet.composer} - {sheet.lyricist} </span>
                                        </div>
                                    </div>
                                </div>
                                <MdPlaylistAdd
                                    onClick={() => handleOpenModal(sheet.id)}
                                    className="add-to-list-icon"
                                    size={38}
                                />
                            </ListGroup.Item>
                        ))}
                    </ListGroup>

                    {totalPages > 1 && (
                        <div className="d-flex justify-content-center mt-4">
                            <Pagination>
                                {renderPaginationItems()}
                            </Pagination>
                        </div>
                    )}
                </>
            )}

            <Modal show={showModal} onHide={handleCloseModal}>
                <Modal.Header closeButton>
                    <Modal.Title>Thêm vào Setlist</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <h5>Chọn từ setlist đã có</h5>
                    {userSetlists.length > 0 ? (
                        <Form.Select
                            className="mb-2"
                            value={selectedSetlistId}
                            onChange={(e) => setSelectedSetlistId(e.target.value)}
                        >
                            <option value="">-- Chọn một setlist --</option>
                            {userSetlists.map(setlist => (
                                <option key={setlist.id} value={setlist.id}>{setlist.name}</option>
                            ))}
                        </Form.Select>
                    ) : (
                        <p>Bạn chưa có setlist nào.</p>
                    )}
                    <Button
                        onClick={handleAddToExistingSetlist}
                        className="w-100"
                        disabled={!selectedSetlistId}
                    >
                        Thêm vào setlist đã chọn
                    </Button>

                    <hr />

                    <h5>Hoặc tạo setlist mới</h5>
                    <Form.Control
                        type="text"
                        placeholder="Tên setlist mới"
                        className="mb-2"
                        value={newSetlistName}
                        onChange={(e) => setNewSetlistName(e.target.value)}
                    />
                    <Button
                        onClick={handleCreateNewSetlist}
                        className="w-100"
                        disabled={!newSetlistName.trim()}
                    >
                        Tạo và thêm vào setlist mới
                    </Button>
                </Modal.Body>
            </Modal>

        </Container>
    );
};

export default SheetListByCollectionPage;