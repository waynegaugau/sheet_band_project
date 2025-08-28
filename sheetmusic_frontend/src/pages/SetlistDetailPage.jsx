import React, { useState, useEffect, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { Container, ListGroup, Alert, Spinner } from 'react-bootstrap';
import AuthContext from '../context/AuthContext';

const SetlistDetailPage = () => {
    const { id } = useParams();
    const [setlist, setSetlist] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { authTokens } = useContext(AuthContext);

    useEffect(() => {
        const fetchSetlist = async () => {
            if (!authTokens) {
                setError("Vui lòng đăng nhập để xem setlist.");
                setLoading(false);
                return;
            }
            try {
                setLoading(true);
                const response = await axios.get(`/api/v1/setlists/${id}/`, {
                    headers: { 'Authorization': `Bearer ${authTokens.access}` }
                });
                console.log('DỮ LIỆU SETLIST TỪ API:', response.data);
                setSetlist(response.data);
            } catch (err) {
                setError("Không thể tải thông tin setlist. Có thể bạn không có quyền truy cập hoặc setlist không tồn tại.");
            } finally {
                setLoading(false);
            }
        };

        fetchSetlist();
    }, [id, authTokens]);

    if (loading) {
        return (
            <Container className="text-center my-4">
                <Spinner animation="border" />
                <p>Đang tải setlist...</p>
            </Container>
        );
    }

    if (error) {
        return <Container className="my-4"><Alert variant="danger">{error}</Alert></Container>;
    }

    if (!setlist) {
        return <Container className="my-4"><Alert variant="info">Không tìm thấy setlist.</Alert></Container>;
    }

    return (
        <Container className="my-4">
            <h1>{setlist.name}</h1>
            <p className="text-muted">{setlist.description}</p>
            <hr />

            {setlist.items && setlist.items.length > 0 ? (
                <ListGroup>
                    {setlist.items.map((item, index) => (
                        <ListGroup.Item
                            key={item.id}
                            as={Link}
                            // Đây là mấu chốt: Link đến trang xem sheet với query param `transpose`
                            to={`/sheets/${item.sheet_version.original_sheet.id}?transpose=${item.sheet_version.transpose_steps}`}
                            action
                            className="d-flex justify-content-between align-items-center"
                        >
                            <div>
                                <span className="fw-bold">{index + 1}. {item.sheet_version.original_sheet.title}</span>
                                <br />
                                <small className="text-muted">Soạn nhạc: {item.sheet_version.original_sheet.composer}</small>
                            </div>
                            <span className="badge bg-primary rounded-pill">
                                Tone: {item.sheet_version.transpose_steps > 0 ? `+${item.sheet_version.transpose_steps}` : item.sheet_version.transpose_steps}
                            </span>
                        </ListGroup.Item>
                    ))}
                </ListGroup>
            ) : (
                <Alert variant="info">Setlist này chưa có bài hát nào.</Alert>
            )}
        </Container>
    );
};

export default SetlistDetailPage;