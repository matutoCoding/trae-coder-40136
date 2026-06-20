import { Router } from 'express'
import { CertificateController } from '../controllers/CertificateController.js'

const router = Router()

router.get('/', CertificateController.getRecords)
router.get('/pending', CertificateController.getPending)
router.get('/history', CertificateController.getHistory)
router.get('/validate/:number', CertificateController.validateCertificate)
router.get('/vehicle/:plateNumber', CertificateController.getByVehicle)
router.get('/:id', CertificateController.getRecord)
router.post('/issue', CertificateController.issueCertificate)

export default router
