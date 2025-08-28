import React, { useState, useEffect, useRef, useContext } from 'react';
import { OpenSheetMusicDisplay, TransposeCalculator } from 'opensheetmusicdisplay';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Button, Row, Col, Modal, Form } from 'react-bootstrap';
import AuthContext from '../context/AuthContext';

const SheetViewerPage = () => {
  const [osmd, setOsmd] = useState(null);
  const [sheetXml, setSheetXml] = useState(null);
  const [transpose, setTranspose] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [sheetInfo, setSheetInfo] = useState({});
  const containerRef = useRef(null);
  const { id } = useParams();

  const { user, authTokens } = useContext(AuthContext);
  const navigate = useNavigate();

  const [showModal, setShowModal] = useState(false);
  const [userSetlists, setUserSetlists] = useState([]);
  const [selectedSetlistId, setSelectedSetlistId] = useState('');
  const [newSetlistName, setNewSetlistName] = useState('');


  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedSetlistId('');
    setNewSetlistName('');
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

  const handleOpenModal = () => {
    if (!user || !authTokens) {
      alert('Vui lòng đăng nhập để thêm bài hát vào setlist.');
      navigate('/login');
      return;
    }
    setShowModal(true);
    fetchUserSetlists();
  };

  const handleAddToExistingSetlist = async () => {
    if (!selectedSetlistId) {
      alert('Vui lòng chọn một setlist.');
      return;
    }
    try {
      const sheetVersionResponse = await axios.post(
        '/api/v1/sheet-versions/create-from-original/',
        { original_sheet_id: id, transpose_steps: transpose }, // Sử dụng id và transpose từ state/params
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

      // Tạo phiên bản sheet với tone hiện tại
      const sheetVersionResponse = await axios.post(
        '/api/v1/sheet-versions/create-from-original/',
        { original_sheet_id: id, transpose_steps: transpose }, // Sử dụng id và transpose từ state/params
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
    const fetchSheet = async () => {
      try {
        // Lấy thông tin sheet từ API
        const sheetResponse = await axios.get(`/api/v1/sheets/${id}/`);
        setSheetInfo(sheetResponse.data); // LƯU THÔNG TIN SHEET VÀO STATE MỚI

        const xmlResponse = await axios.get(`/api/v1/sheets/${id}/get_musicxml/`);
        setSheetXml(xmlResponse.data);
        const xmlData = xmlResponse.data;
        setSheetXml(xmlData);

      } catch (error) {
        console.error("Lỗi khi tải sheet nhạc:", error);
      }
    };
    fetchSheet();
  }, [id]);

  useEffect(() => {
    if (containerRef.current && sheetXml) {
      const osmdInstance = new OpenSheetMusicDisplay(containerRef.current, {
        backend: "svg",
        drawTitle: false,
        drawSubtitle: false,
        drawComposer: false,
        drawLyricist: false,
        drawMeasureNumbersOnlyAtSystemStart: true,
        drawingParameters: "default",
        spacingFactor: 3,
        noteheadDistance: 2,
        systemSpacing: 3.5,
        measureSpacing: 1.2,
        defaultFontFamily: "Arial",
        //defaultFontStyle: 1,
        //spacingFactorSoftmax: 100,
        //spacingBetweenTextLines: 20,
        //drawingParameters: "compacttight",
      });
      osmdInstance.EngravingRules.LyricsAlignmentStandard = 5;
      osmdInstance.EngravingRules.PickupMeasureWidthMultiplier = 1.8;
      osmdInstance.EngravingRules.UseXMLMeasureNumbers = false;
      osmdInstance.load(sheetXml).then(() => {
        //osmdInstance.TransposeCalculator = new TransposeCalculator();

        osmdInstance.render();
        setOsmd(osmdInstance);
      });
    }
  }, [sheetXml]);

  const handleTransposeButtons = (steps) => {
    if (osmd && osmd.Sheet) {
      const newTransposeValue = transpose + steps;
      osmd.TransposeCalculator = new TransposeCalculator();
      osmd.Sheet.Transpose = newTransposeValue;
      osmd.updateGraphic();
      osmd.render();
      setTranspose(newTransposeValue);
    }
  };

  const handleReset = () => {
    setTranspose(0);
    setZoom(1);
    osmd.Sheet.Transpose = 0;
    osmd.updateGraphic();
    osmd.render();
    osmd.updateGraphic();
    osmd.render();
    console.log("Đã reset transpose và zoom.");
  };

  const handleZoom = (factor) => {
    if (osmd) {
      const newZoom = Math.max(0.5, Math.min(zoom * factor, 3));
      osmd.zoom = newZoom;
      osmd.render();
      setZoom(newZoom);
      console.log("Zoom:", newZoom);
    }
  };

  const handleResetZoom = () => {
    if (osmd) {
      osmd.zoom = 1;
      osmd.render();
      setZoom(1);
      console.log("Reset zoom về 100%");
    }
  };

  if (!sheetXml) {
    return <Container>Đang tải sheet nhạc...</Container>;
  }

  const collection = sheetInfo.collections && sheetInfo.collections.length > 0
    ? sheetInfo.collections[0]
    : null;

  return (
    <Container className="my-4">
      {/* HIỂN THỊ THÔNG TIN SHEET NHẠC Ở ĐÂY */}
      <div className="mb-4">

        <h2 className="text-center">{sheetInfo.title}</h2>
        {collection ? (
          <p className="text-center">{collection.collection.name} {collection.number} | {sheetInfo.composer} - {sheetInfo.lyricist}</p>
        ) : (
          <p className="text-center">{sheetInfo.composer} - {sheetInfo.lyricist}</p>
        )}

      </div>

      <Row className="mb-3">
        <Col className="d-flex align-items-center">
          <Button onClick={() => handleTransposeButtons(-1)} className="me-2">-1</Button>
          <Button onClick={handleReset} variant="secondary" className="me-2">
            Tone hiện tại: {transpose > 0 ? `+${transpose}` : transpose}
          </Button>
          <Button onClick={() => handleTransposeButtons(1)} className="me-4">+1</Button>
          <Button onClick={handleOpenModal} className="ms-auto" variant="success">
            Thêm vào setlist
          </Button>

          {/* Zoom controls */}
          <Button onClick={() => handleZoom(0.9)} className="me-2">Zoom -</Button>
          <Button onClick={handleResetZoom} variant="secondary" className="me-2">Reset Zoom</Button>
          <Button onClick={() => handleZoom(1.1)}>Zoom +</Button>

        </Col>
      </Row>

      <div ref={containerRef} style={
        {
          border: '1px solid #ccc', padding: '5px'
        }
      }
      />
      <Modal show={showModal} onHide={handleCloseModal}>
        <Modal.Header closeButton>
          <Modal.Title>Thêm vào Setlist</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>
            <b>Tên bài hát:</b> {sheetInfo.title} <br />
            <b>Tone hiện tại:</b> {transpose > 0 ? `+${transpose}` : transpose}
          </p>
          <hr />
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

export default SheetViewerPage;