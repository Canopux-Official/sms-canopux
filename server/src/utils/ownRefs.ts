import mongoose from 'mongoose';
import Stream from '../models/Stream';
import Subject from '../models/Subject';
import TargetExam from '../models/TargetExam';

const owns = async (model: mongoose.Model<any>, input: unknown, organizationId: any): Promise<boolean> => {
  const ids = [...new Set((Array.isArray(input) ? input : [input]).filter(Boolean).map(String))];
  if (ids.length === 0) return true;
  if (!ids.every((id) => mongoose.Types.ObjectId.isValid(id))) return false;
  return (await model.countDocuments({ _id: { $in: ids }, organizationId })) === ids.length;
};

export const FOREIGN_REF_MESSAGE = 'Unknown stream, subject or target exam';

export const ownsRefs = async (
  organizationId: any,
  refs: { streams?: unknown; targetExams?: unknown; subjects?: unknown }
): Promise<boolean> =>
  (await Promise.all([
    owns(Stream, refs.streams, organizationId),
    owns(TargetExam, refs.targetExams, organizationId),
    owns(Subject, refs.subjects, organizationId),
  ])).every(Boolean);
