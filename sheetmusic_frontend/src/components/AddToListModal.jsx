import React, { useState, useEffect, useContext } from 'react';
import { Modal, Button, Form, Alert, Spinner } from 'react-bootstrap';
import axios from 'axios';
import AuthContext from '../context/AuthContext';

const AddToListModal = ({ show, handleClose, onAdded }) => {
  const [userSetlists, setUserSetlists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSetlistId, setSelectedSetlistId] = useState(null);
  const [newSetlistName, setNewSetlistName] = useState('');
  const { authTokens } = useContext(AuthContext);

  useEffect(() => {
    if (show) {
      const fetchSetlists = async () => {
        setLoading(true);
        try {
          const response = await axios.get('/api/v1/setlists/', {
            headers: { 'Authorization': `Bearer ${authTokens.access}` }
          });
          setUserSetlists(response.data.results);
        } catch (err) {
          setError('Không thể tải danh sách setlist.');
        } finally {
          setLoading(false);
        }
      };
      fetchSetlists();
    }
  }, [show, authTokens]);

  const handleAddToExistingSetlist = async () => {
    if (!selectedSetlistId) {
      alert('Vui lòng chọn một setlist.');
      return;
    }

    // Tạo SheetVersion và SetlistItem
    // Logic này sẽ được truyền từ SheetsPage.jsx
    onAdded(selectedSetlistId, newSetlistName);
  };

  const handleCreateNewSetlist = async () => {
    if (!newSetlistName) {
      alert('Vui lòng nhập tên cho setlist mới.');
      return;
    }

    // Tạo Setlist và SetlistItem mới
    // Logic này sẽ được truyền từ SheetsPage.jsx
    onAdded(null, newSetlistName);
  };

  return (
    <Modal show={show} onHide={handleClose}>
      <Modal.Header closeButton>
        <Modal.Title>Thêm vào Setlist</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {loading ? (
          <Spinner animation="border" />
        ) : error ? (
          <Alert variant="danger">{error}</Alert>
        ) : (
          <>
            <h4>Setlist đã có:</h4>
            {userSetlists.length > 0 ? (
              <Form.Select onChange={(e) => setSelectedSetlistId(e.target.value)}>
                <option>Chọn một setlist</option>
                {userSetlists.map(setlist => (
                  <option key={setlist.id} value={setlist.id}>{setlist.name}</option>
                ))}
              </Form.Select>
            ) : (
              <p>Bạn chưa có setlist nào.</p>
            )}
            <Button onClick={handleAddToExistingSetlist} className="w-100 mt-2" disabled={!selectedSetlistId}>
              Thêm vào setlist đã có
            </Button>

            <hr />

            <h4>Hoặc tạo setlist mới:</h4>
            <Form.Control
              type="text"
              placeholder="Tên setlist mới"
              value={newSetlistName}
              onChange={(e) => setNewSetlistName(e.target.value)}
            />
            <Button onClick={handleCreateNewSetlist} className="w-100 mt-2" disabled={!newSetlistName}>
              Tạo và thêm vào setlist mới
            </Button>
          </>
        )}
      </Modal.Body>
    </Modal>
  );
};

export default AddToListModal;