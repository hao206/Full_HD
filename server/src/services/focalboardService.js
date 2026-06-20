const axios = require('axios');

const FOCALBOARD_URL = process.env.FOCALBOARD_URL;
const FOCALBOARD_TOKEN = process.env.FOCALBOARD_ADMIN_TOKEN;

// Mock mode: không có FOCALBOARD_URL → log thay vì gọi thật
const isMockMode = !FOCALBOARD_URL;

if (isMockMode) {
  console.log('⚠️  Focalboard: MOCK MODE (FOCALBOARD_URL chưa được cài đặt)');
}

const focalboardAPI = axios.create({
  baseURL: `${FOCALBOARD_URL}/api/v1`,
  headers: {
    'Authorization': `Bearer ${FOCALBOARD_TOKEN}`,
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

/**
 * Helper: log mock action trong dev
 */
function mockLog(action, data) {
  console.log(`[FOCALBOARD MOCK] ${action}:`, JSON.stringify(data, null, 2));
  return { mock: true, action, data };
}

/**
 * Tạo board mới khi project được tạo
 * @param {string} projectId
 * @param {string} projectName
 * @returns {Promise<{boardId: string}>}
 */
async function createBoardForProject(projectId, projectName) {
  if (isMockMode) {
    const mockBoardId = `mock-board-${projectId}`;
    mockLog('createBoardForProject', { projectId, projectName, mockBoardId });
    return { boardId: mockBoardId };
  }

  try {
    // Bước 1: Tạo team board
    const boardRes = await focalboardAPI.post('/boards', {
      title: projectName,
      type: 'board',
      description: `Workspace cho dự án: ${projectName}`,
      // Tạo với cấu trúc Kanban mặc định
      columnCalculations: {},
      properties: [],
      cardProperties: [
        { id: 'assignee', name: 'Người thực hiện', type: 'person' },
        { id: 'deadline', name: 'Deadline', type: 'date' },
        { id: 'priority', name: 'Mức ưu tiên', type: 'select',
          options: [
            { id: 'high', value: 'Cao', color: 'propColorRed' },
            { id: 'medium', value: 'Trung bình', color: 'propColorYellow' },
            { id: 'low', value: 'Thấp', color: 'propColorGreen' },
          ],
        },
        { id: 'drive_link', name: 'Link nộp bài (Drive)', type: 'url' },
        { id: 'leader_note', name: 'Ghi chú nhóm trưởng', type: 'text' },
      ],
    });

    const boardId = boardRes.data?.id;

    // Bước 2: Tạo view Kanban với 4 cột mặc định
    await focalboardAPI.post(`/boards/${boardId}/views`, {
      title: 'Kanban',
      type: 'board',
      columnCalculations: {},
      groupById: 'status',
    });

    return { boardId };
  } catch (err) {
    console.error('❌ Focalboard createBoard error:', err.response?.data || err.message);
    // Graceful degradation: không crash app nếu Focalboard lỗi
    return { boardId: null, error: err.message };
  }
}

/**
 * Thêm thành viên vào board khi được phê duyệt
 * @param {string} boardId
 * @param {string} focalboardUserId
 * @param {string} role - 'admin' | 'editor' | 'viewer'
 */
async function addMemberToBoard(boardId, focalboardUserId, role = 'editor') {
  if (isMockMode || !boardId || boardId.startsWith('mock-')) {
    mockLog('addMemberToBoard', { boardId, focalboardUserId, role });
    return { success: true, mock: true };
  }

  try {
    await focalboardAPI.post(`/boards/${boardId}/members`, {
      userId: focalboardUserId,
      roles: role,
      schemeAdmin: role === 'admin',
      schemeEditor: role === 'editor',
      schemeViewer: role === 'viewer',
    });
    return { success: true };
  } catch (err) {
    console.error('❌ Focalboard addMember error:', err.response?.data || err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Xoá thành viên khỏi board
 */
async function removeMemberFromBoard(boardId, focalboardUserId) {
  if (isMockMode || !boardId || boardId.startsWith('mock-')) {
    mockLog('removeMemberFromBoard', { boardId, focalboardUserId });
    return { success: true, mock: true };
  }

  try {
    await focalboardAPI.delete(`/boards/${boardId}/members/${focalboardUserId}`);
    return { success: true };
  } catch (err) {
    console.error('❌ Focalboard removeMember error:', err.response?.data || err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Xoá board khi project bị xoá
 */
async function deleteBoard(boardId) {
  if (isMockMode || !boardId || boardId.startsWith('mock-')) {
    mockLog('deleteBoard', { boardId });
    return { success: true, mock: true };
  }

  try {
    await focalboardAPI.delete(`/boards/${boardId}`);
    return { success: true };
  } catch (err) {
    console.error('❌ Focalboard deleteBoard error:', err.response?.data || err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Cập nhật quyền thành viên trong board
 */
async function updateMemberRole(boardId, focalboardUserId, role) {
  if (isMockMode || !boardId || boardId.startsWith('mock-')) {
    mockLog('updateMemberRole', { boardId, focalboardUserId, role });
    return { success: true, mock: true };
  }

  try {
    await focalboardAPI.put(`/boards/${boardId}/members/${focalboardUserId}`, {
      roles: role,
      schemeAdmin: role === 'admin',
      schemeEditor: role === 'editor',
      schemeViewer: role === 'viewer',
    });
    return { success: true };
  } catch (err) {
    console.error('❌ Focalboard updateMemberRole error:', err.response?.data || err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Map CampusForge role sang Focalboard role
 */
function mapRoleToFocalboard(projectRole) {
  switch (projectRole) {
    case 'leader':
    case 'vice':
      return 'editor';
    case 'member':
    default:
      return 'editor';
  }
}

module.exports = {
  createBoardForProject,
  addMemberToBoard,
  removeMemberFromBoard,
  deleteBoard,
  updateMemberRole,
  mapRoleToFocalboard,
};
