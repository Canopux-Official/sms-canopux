import { Request, Response } from 'express';
import mongoose from 'mongoose';
import DemoRequest, { DEMO_STATUSES } from '../../models/DemoRequest';

const serialize = (doc: any) => ({
  id: doc._id,
  name: doc.name,
  institute: doc.institute,
  phone: doc.phone,
  city: doc.city,
  status: doc.status,
  createdAt: doc.createdAt,
});

export const listDemoRequests = async (_req: Request, res: Response) => {
  try {
    const [requests, newCount] = await Promise.all([
      DemoRequest.find().sort({ createdAt: -1 }).limit(500).lean(),
      DemoRequest.countDocuments({ status: 'new' }),
    ]);
    return res.status(200).json({ success: true, requests: requests.map(serialize), newCount });
  } catch (error) {
    console.error('Error listing demo requests:', error);
    return res.status(500).json({ success: false, message: 'Could not load demo requests' });
  }
};

export const updateDemoRequest = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const status = req.body?.status;
    if (!mongoose.Types.ObjectId.isValid(id) || !DEMO_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid request or status' });
    }
    const request = await DemoRequest.findByIdAndUpdate(id, { $set: { status } }, { returnDocument: 'after' }).lean();
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    return res.status(200).json({ success: true, request: serialize(request) });
  } catch (error) {
    console.error('Error updating demo request:', error);
    return res.status(500).json({ success: false, message: 'Could not update the request' });
  }
};

export const deleteDemoRequest = async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ success: false, message: 'Invalid request' });
    const request = await DemoRequest.findByIdAndDelete(id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error deleting demo request:', error);
    return res.status(500).json({ success: false, message: 'Could not delete the request' });
  }
};
