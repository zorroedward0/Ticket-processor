import { Router } from 'express';
import { ticketController } from '../../dependencies/dependencies';
import { uploadJsonOrXlsx } from '../../middlewares/file.middleware';

const router = Router()
const ticketControllerInstance = ticketController;

router.post('/many', uploadJsonOrXlsx('file'), ticketControllerInstance.createMany.bind(ticketControllerInstance));
router.post('/', ticketControllerInstance.create.bind(ticketControllerInstance));
router.put('/:id', ticketControllerInstance.update.bind(ticketControllerInstance));
router.get('/', ticketControllerInstance.getAll.bind(ticketControllerInstance));
router.get('/review/:review', ticketControllerInstance.getAllByReview.bind(ticketControllerInstance));
router.get('/search/:query', ticketControllerInstance.search.bind(ticketControllerInstance));

export default router;