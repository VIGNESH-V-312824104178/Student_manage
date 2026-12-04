import { Router } from 'express';
import {
  listStudents,
  getStats,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
} from '../controllers/studentController.js';

const router = Router();

router.get('/stats', getStats);
router.get('/', listStudents);
router.get('/:id', getStudentById);
router.post('/', createStudent);
router.put('/:id', updateStudent);
router.delete('/:id', deleteStudent);

export default router;
