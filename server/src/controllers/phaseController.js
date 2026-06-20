const { PrismaClient } = require('@prisma/client');
const { z } = require('zod');

const prisma = new PrismaClient();

const phaseSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(1000).optional().nullable(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  orderIndex: z.number().int().min(0).optional(),
});

// GET /api/projects/:id/phases
const getPhases = async (req, res, next) => {
  try {
    const phases = await prisma.phase.findMany({
      where: { projectId: req.params.id },
      orderBy: { orderIndex: 'asc' },
    });
    res.json({ phases });
  } catch (err) { next(err); }
};

// POST /api/projects/:id/phases
const createPhase = async (req, res, next) => {
  try {
    const data = phaseSchema.parse(req.body);

    // Auto-set orderIndex nếu không có
    if (data.orderIndex === undefined) {
      const count = await prisma.phase.count({ where: { projectId: req.params.id } });
      data.orderIndex = count;
    }

    const phase = await prisma.phase.create({
      data: {
        projectId: req.params.id,
        title: data.title,
        description: data.description || null,
        startDate: data.startDate ? new Date(data.startDate) : null,
        endDate: data.endDate ? new Date(data.endDate) : null,
        orderIndex: data.orderIndex,
      },
    });
    res.status(201).json({ phase });
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message });
    next(err);
  }
};

// PUT /api/projects/:id/phases/:phaseId
const updatePhase = async (req, res, next) => {
  try {
    const data = phaseSchema.partial().parse(req.body);

    const phase = await prisma.phase.update({
      where: { id: req.params.phaseId },
      data: {
        ...(data.title && { title: data.title }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.startDate !== undefined && { startDate: data.startDate ? new Date(data.startDate) : null }),
        ...(data.endDate !== undefined && { endDate: data.endDate ? new Date(data.endDate) : null }),
        ...(data.orderIndex !== undefined && { orderIndex: data.orderIndex }),
      },
    });
    res.json({ phase });
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message });
    next(err);
  }
};

// DELETE /api/projects/:id/phases/:phaseId
const deletePhase = async (req, res, next) => {
  try {
    await prisma.phase.delete({ where: { id: req.params.phaseId } });
    res.json({ message: 'Đã xoá giai đoạn' });
  } catch (err) { next(err); }
};

// PATCH /api/projects/:id/phases/reorder
const reorderPhases = async (req, res, next) => {
  try {
    const { phases } = z.object({
      phases: z.array(z.object({ id: z.string(), orderIndex: z.number().int() })),
    }).parse(req.body);

    await prisma.$transaction(
      phases.map((p) =>
        prisma.phase.update({ where: { id: p.id }, data: { orderIndex: p.orderIndex } })
      )
    );

    res.json({ message: 'Đã cập nhật thứ tự' });
  } catch (err) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors[0].message });
    next(err);
  }
};

module.exports = { getPhases, createPhase, updatePhase, deletePhase, reorderPhases };
