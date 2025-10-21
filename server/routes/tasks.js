const express = require('express');
const Task = require('../models/Task');
const router = express.Router();

// ✅ GET ALL TASKS with filters and search
router.get('/', async (req, res) => {
  try {
    console.log('📥 Tasks query:', req.query);
    
    const { filter, search } = req.query;
    let query = {};

    // Filter by completion status
    if (filter === 'active') {
      query.completed = false;
    } else if (filter === 'completed') {
      query.completed = true;
    }

    // Search in title and description
    if (search && search.trim()) {
      query.$or = [
        { title: { $regex: search.trim(), $options: 'i' } },
        { description: { $regex: search.trim(), $options: 'i' } }
      ];
    }

    const tasks = await Task.find(query)
      .sort({ createdAt: -1 })
      .select('-__v')
      .lean();
    
    console.log(`📊 Found ${tasks.length} tasks`);
    res.json(tasks);
  } catch (error) {
    console.error('❌ Tasks GET error:', error);
    res.status(500).json({ message: 'Failed to fetch tasks', error: error.message });
  }
});

// ✅ CREATE NEW TASK
router.post('/', async (req, res) => {
  try {
    console.log('📥 Creating task:', req.body);
    
    const { title, description, priority, dueDate } = req.body;
    
    if (!title || title.trim().length === 0) {
      return res.status(400).json({ message: 'Task title is required' });
    }

    const task = new Task({
      title: title.trim(),
      description: description ? description.trim() : 'No description',
      priority: priority || 'medium',
      dueDate: dueDate ? new Date(dueDate) : null,
      completed: false
    });
    
    await task.save();
    const populatedTask = await Task.findById(task._id).lean();
    
    console.log('✅ Task created:', populatedTask._id);
    res.status(201).json(populatedTask);
  } catch (error) {
    console.error('❌ Task creation error:', error);
    res.status(400).json({ message: error.message });
  }
});

// ✅ FIXED: TOGGLE TASK COMPLETION
router.patch('/:id/toggle', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🔄 Toggling task:', id);
    
    // ✅ FIXED: First find current state, then toggle
    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    
    // Toggle completion status
    task.completed = !task.completed;
    task.updatedAt = Date.now();
    
    await task.save();
    
    const updatedTask = await Task.findById(id).lean();
    
    console.log('✅ Task toggled:', updatedTask._id, 'New status:', updatedTask.completed);
    res.json(updatedTask);
    
  } catch (error) {
    console.error('❌ Toggle task error:', error);
    res.status(500).json({ message: 'Failed to update task', error: error.message });
  }
});

// ✅ DELETE TASK
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🗑️ Deleting task:', id);
    
    const task = await Task.findByIdAndDelete(id);
    
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    
    console.log('✅ Task deleted:', id);
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('❌ Delete task error:', error);
    res.status(500).json({ message: 'Failed to delete task', error: error.message });
  }
});

// ✅ UPDATE TASK (full update)
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('✏️ Updating task:', id, req.body);
    
    const task = await Task.findByIdAndUpdate(
      id,
      { 
        ...req.body, 
        updatedAt: Date.now() 
      },
      { new: true, runValidators: true }
    ).lean();
    
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }
    
    console.log('✅ Task updated:', task._id);
    res.json(task);
  } catch (error) {
    console.error('❌ Update task error:', error);
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;