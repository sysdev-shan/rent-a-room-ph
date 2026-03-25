import { db, collection, doc, addDoc, updateDoc, deleteDoc, getDocs, getDoc } from './firebase'

const ACTIVITIES = 'activities'
const NOTIFICATIONS = 'notifications'

export const createNotification = async (data) => {
  try {
    const notificationData = {
      ...data,
      read: false,
      created_at: new Date().toISOString()
    }
    const docRef = await addDoc(collection(db, NOTIFICATIONS), notificationData)
    return { id: docRef.id, ...notificationData }
  } catch (error) {
    console.error('Error creating notification:', error)
    throw error
  }
}

export const clearActivities = async () => {
  try {
    const snapshot = await getDocs(collection(db, ACTIVITIES))
    const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref))
    await Promise.all(deletePromises)
    return { success: true, deleted: snapshot.size }
  } catch (error) {
    console.error('Error clearing activities:', error)
    return { success: false, deleted: 0 }
  }
}

export const addToActivity = async (data) => {
  try {
    const activityData = {
      ...data,
      timestamp: new Date().toISOString()
    }
    const docRef = await addDoc(collection(db, ACTIVITIES), activityData)
    return { id: docRef.id, ...activityData }
  } catch (error) {
    console.error('Error adding to activity:', error)
    throw error
  }
}

export const getRoomWithTenant = async (roomId) => {
  try {
    const roomDoc = await getDoc(doc(db, 'rooms', roomId))
    if (!roomDoc.exists()) return null
    
    const room = { id: roomDoc.id, ...roomDoc.data() }
    
    if (room.tenant_id) {
      const tenantDoc = await getDoc(doc(db, 'tenants', room.tenant_id))
      if (tenantDoc.exists()) {
        room.tenant = { id: tenantDoc.id, ...tenantDoc.data() }
      }
    }
    
    return room
  } catch (error) {
    console.error('Error getting room with tenant:', error)
    return null
  }
}

export const getTenantWithRoom = async (tenantId) => {
  try {
    const tenantDoc = await getDoc(doc(db, 'tenants', tenantId))
    if (!tenantDoc.exists()) return null
    
    const tenant = { id: tenantDoc.id, ...tenantDoc.data() }
    
    if (tenant.room_id) {
      const roomDoc = await getDoc(doc(db, 'rooms', tenant.room_id))
      if (roomDoc.exists()) {
        tenant.room = { id: roomDoc.id, ...roomDoc.data() }
      }
    }
    
    return tenant
  } catch (error) {
    console.error('Error getting tenant with room:', error)
    return null
  }
}

export const getLastPaymentForRoom = async (roomId) => {
  try {
    const paymentsSnapshot = await getDocs(collection(db, 'payments'))
    const payments = paymentsSnapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.room_id === roomId && p.status === 'paid')
      .sort((a, b) => new Date(b.paid_date) - new Date(a.paid_date))
    
    return payments[0] || null
  } catch (error) {
    console.error('Error getting last payment for room:', error)
    return null
  }
}

export const getTenantTotalPaid = async (tenantId) => {
  try {
    const paymentsSnapshot = await getDocs(collection(db, 'payments'))
    const payments = paymentsSnapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.tenant_id === tenantId && p.status === 'paid')
    
    return payments.reduce((sum, p) => sum + (p.amount || 0), 0)
  } catch (error) {
    console.error('Error getting tenant total paid:', error)
    return 0
  }
}

export const cascadeOnTenantCreated = async (api, tenantData, roomId) => {
  try {
    const room = roomId ? await getRoomWithTenant(roomId) : null
    const roomNumber = room?.number || ''
    
    const createData = {
      ...tenantData,
      room_number: roomNumber,
      total_paid: 0,
      created_at: new Date().toISOString()
    }
    
    const result = await api.createTenant(createData)
    const tenantId = result.id || result
    
    if (roomId && room) {
      await api.updateRoom(roomId, {
        status: 'occupied',
        tenant_id: tenantId,
        tenant_name: tenantData.name,
        payment_status: room.payment_status || 'pending',
        due_date: calculateDueDate(tenantData.move_in_date)
      })
    }
    
    if (room) {
      await createNotification({
        type: 'tenant',
        title: 'New Tenant',
        message: `${tenantData.name} moved into Room ${roomNumber}`,
        icon: 'person_add'
      })
    }
    
    await addToActivity({
      type: 'tenant',
      title: 'New Tenant',
      description: `${tenantData.name} moved into Room ${roomNumber}`,
      icon: 'person_add',
      color: 'primary-container'
    })
    
    return { id: tenantId, ...createData }
  } catch (error) {
    console.error('Error in cascadeOnTenantCreated:', error)
    throw error
  }
}

export const cascadeOnTenantUpdated = async (api, tenantId, oldRoomId, newRoomId, data) => {
  try {
    const oldRoom = oldRoomId ? await getRoomWithTenant(oldRoomId) : null
    const newRoom = newRoomId ? await getRoomWithTenant(newRoomId) : null
    
    const roomNumber = newRoom?.number || oldRoom?.number || ''
    
    const updateData = {
      ...data,
      room_number: roomNumber
    }
    
    await api.updateTenant(tenantId, updateData)
    
    if (newRoomId !== oldRoomId) {
      if (oldRoomId && oldRoom) {
        await api.updateRoom(oldRoomId, {
          status: 'vacant',
          tenant_id: null,
          tenant_name: null,
          payment_status: 'pending'
        })
      }
      
      if (newRoomId && newRoom) {
        await api.updateRoom(newRoomId, {
          status: 'occupied',
          tenant_id: tenantId,
          tenant_name: data.name,
          payment_status: newRoom.payment_status || 'pending',
          due_date: calculateDueDate(data.move_in_date)
        })
        
        await createNotification({
          type: 'tenant',
          title: 'Room Changed',
          message: `${data.name} moved from Room ${oldRoom?.number || 'N/A'} to Room ${newRoom.number}`,
          icon: 'swap_horiz'
        })
      }
    }
    
    return { success: true }
  } catch (error) {
    console.error('Error in cascadeOnTenantUpdated:', error)
    throw error
  }
}

export const cascadeOnTenantDeleted = async (api, tenantId, roomId) => {
  try {
    const tenant = await api.getTenant(tenantId)
    const room = roomId ? await api.getRoom(roomId) : null
    
    if (roomId) {
      await api.updateRoom(roomId, {
        status: 'vacant',
        tenant_id: null,
        tenant_name: null,
        payment_status: 'pending'
      })
    }
    
    if (tenant) {
      await createNotification({
        type: 'tenant',
        title: 'Tenant Removed',
        message: `${tenant.name} moved out of Room ${tenant.room_number || room?.number || 'N/A'}`,
        icon: 'person_remove'
      })
      
      await addToActivity({
        type: 'tenant',
        title: 'Tenant Removed',
        description: `${tenant.name} moved out`,
        icon: 'person_remove',
        color: 'error-container'
      })
    }
    
    await api.deleteTenant(tenantId)
    
    return { success: true }
  } catch (error) {
    console.error('Error in cascadeOnTenantDeleted:', error)
    throw error
  }
}

export const cascadeOnPaymentCreated = async (api, paymentData, tenant, room) => {
  try {
    const currentMonth = new Date().toISOString().slice(0, 7)
    
    const createData = {
      tenant_id: tenant?.id || paymentData.tenant_id,
      tenant_name: tenant?.name || paymentData.tenant_name,
      room_id: room?.id || paymentData.room_id,
      room_number: room?.number || paymentData.room_number,
      amount: paymentData.amount,
      due_date: paymentData.due_date || calculateDueDate(tenant?.move_in_date),
      type: paymentData.type || 'rent',
      payment_method: paymentData.payment_method || 'cash',
      status: 'paid',
      paid_date: new Date().toISOString().split('T')[0],
      month: currentMonth,
      notes: paymentData.notes || '',
      created_at: new Date().toISOString()
    }
    
    const result = await api.createPayment(createData)
    const paymentId = result.id || result
    
    if (room) {
      await api.updateRoom(room.id, {
        payment_status: 'paid',
        last_payment_date: createData.paid_date,
        last_payment_amount: createData.amount
      })
    }
    
    if (tenant) {
      const totalPaid = await getTenantTotalPaid(tenant.id)
      await api.updateTenant(tenant.id, {
        last_payment_date: createData.paid_date,
        last_payment_amount: createData.amount,
        total_paid: totalPaid + createData.amount
      })
    }
    
    await createNotification({
      type: 'payment',
      title: 'Payment Received',
      message: `₱${Number(createData.amount).toLocaleString()} from ${createData.tenant_name || 'Tenant'}`,
      icon: 'payments'
    })
    
    await addToActivity({
      type: 'payment',
      title: 'Payment Received',
      description: `₱${Number(createData.amount).toLocaleString()} from ${createData.tenant_name || 'Tenant'}`,
      icon: 'payments',
      color: 'secondary-container'
    })
    
    return { id: paymentId, ...createData }
  } catch (error) {
    console.error('Error in cascadeOnPaymentCreated:', error)
    throw error
  }
}

export const cascadeOnPaymentUpdated = async (api, paymentId, oldData, newData) => {
  try {
    const oldStatus = oldData.status
    const newStatus = newData.status
    
    await api.updatePayment(paymentId, newData)
    
    if (oldStatus !== newStatus) {
      if (newStatus === 'paid') {
        if (oldData.room_id) {
          await api.updateRoom(oldData.room_id, {
            payment_status: 'paid',
            last_payment_date: new Date().toISOString().split('T')[0],
            last_payment_amount: newData.amount || oldData.amount
          })
        }
        
        if (oldData.tenant_id) {
          const totalPaid = await getTenantTotalPaid(oldData.tenant_id)
          await api.updateTenant(oldData.tenant_id, {
            last_payment_date: new Date().toISOString().split('T')[0],
            last_payment_amount: newData.amount || oldData.amount,
            total_paid: totalPaid + (newData.amount || oldData.amount)
          })
        }
        
        await createNotification({
          type: 'payment',
          title: 'Payment Marked Paid',
          message: `₱${Number(newData.amount || oldData.amount).toLocaleString()} for Room ${oldData.room_number || 'N/A'}`,
          icon: 'check_circle'
        })
      } else if (oldStatus === 'paid') {
        if (oldData.room_id) {
          await api.updateRoom(oldData.room_id, {
            payment_status: 'pending'
          })
        }
        
        await createNotification({
          type: 'payment',
          title: 'Payment Status Changed',
          message: `Payment for Room ${oldData.room_number || 'N/A'} marked as ${newStatus}`,
          icon: 'edit'
        })
      }
    }
    
    await createNotification({
      type: 'payment',
      title: 'Payment Updated',
      message: `Payment for Room ${oldData.room_number || 'N/A'} updated`,
      icon: 'edit'
    })
    
    return { success: true }
  } catch (error) {
    console.error('Error in cascadeOnPaymentUpdated:', error)
    throw error
  }
}

export const cascadeOnRoomCreated = async (api, roomData) => {
  try {
    const createData = {
      ...roomData,
      payment_status: 'pending',
      status: roomData.status || 'vacant',
      created_at: new Date().toISOString()
    }
    
    const result = await api.createRoom(createData)
    const roomId = result.id || result
    
    await addToActivity({
      type: 'room',
      title: 'Room Added',
      description: `Room ${roomData.number} is now available`,
      icon: 'meeting_room',
      color: 'tertiary-container'
    })
    
    return { id: roomId, ...createData }
  } catch (error) {
    console.error('Error in cascadeOnRoomCreated:', error)
    throw error
  }
}

export const cascadeOnRoomUpdated = async (api, roomId, oldData, newData) => {
  try {
    const oldStatus = oldData.status
    const newStatus = newData.status
    
    if (oldStatus !== newStatus) {
      if (newStatus === 'vacant') {
        await api.updateRoom(roomId, {
          tenant_id: null,
          tenant_name: null,
          payment_status: 'pending'
        })
        
        if (oldData.tenant_name) {
          await createNotification({
            type: 'room',
            title: 'Room Vacated',
            message: `${oldData.tenant_name} moved out of Room ${oldData.number}`,
            icon: 'door_open'
          })
        }
      }
      
      if (newStatus === 'occupied' && newData.tenant_name) {
        await api.updateRoom(roomId, {
          status: 'occupied',
          tenant_name: newData.tenant_name,
          payment_status: 'pending'
        })
      }
    }
    
    await api.updateRoom(roomId, newData)
    
    return { success: true }
  } catch (error) {
    console.error('Error in cascadeOnRoomUpdated:', error)
    throw error
  }
}

export const cascadeOnRoomDeleted = async (api, roomId, roomData) => {
  try {
    if (roomData.tenant_name) {
      await createNotification({
        type: 'room',
        title: 'Room Deleted',
        message: `Room ${roomData.number} with ${roomData.tenant_name} has been deleted`,
        icon: 'delete'
      })
    }
    
    await api.deleteRoom(roomId)
    
    return { success: true }
  } catch (error) {
    console.error('Error in cascadeOnRoomDeleted:', error)
    throw error
  }
}

export const markOverduePayments = async (api) => {
  try {
    const today = new Date().toISOString().split('T')[0]
    const payments = await api.getPayments()
    
    let overdueCount = 0
    
    for (const payment of payments) {
      if (payment.status === 'pending' && payment.due_date && payment.due_date < today) {
        await api.updatePayment(payment.id, { status: 'overdue' })
        overdueCount++
        
        await createNotification({
          type: 'payment',
          title: 'Payment Overdue',
          message: `Payment for Room ${payment.room_number} is overdue`,
          icon: 'warning'
        })
      }
    }
    
    return { overdueCount }
  } catch (error) {
    console.error('Error in markOverduePayments:', error)
    throw error
  }
}

export const getOverduePayments = async () => {
  try {
    const paymentsSnapshot = await getDocs(collection(db, 'payments'))
    const today = new Date().toISOString().split('T')[0]
    
    return paymentsSnapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.status === 'pending' && p.due_date && p.due_date < today)
  } catch (error) {
    console.error('Error getting overdue payments:', error)
    return []
  }
}

export const getUnpaidRooms = async () => {
  try {
    const roomsSnapshot = await getDocs(collection(db, 'rooms'))
    return roomsSnapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(r => r.status === 'occupied' && r.payment_status !== 'paid')
  } catch (error) {
    console.error('Error getting unpaid rooms:', error)
    return []
  }
}

export const calculateDueDate = (moveInDate) => {
  if (!moveInDate) {
    return new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1).toISOString().split('T')[0]
  }
  
  const moveDay = new Date(moveInDate).getDate()
  const now = new Date()
  let dueDate = new Date(now.getFullYear(), now.getMonth() + 1, moveDay)
  
  if (dueDate < now) {
    dueDate = new Date(now.getFullYear(), now.getMonth() + 2, moveDay)
  }
  
  return dueDate.toISOString().split('T')[0]
}

export const migrateExistingData = async (api) => {
  try {
    const rooms = await api.getRooms()
    const tenants = await api.getTenants()
    
    for (const room of rooms) {
      const updates = {}
      let needsUpdate = false
      
      if (!room.payment_status) {
        updates.payment_status = 'pending'
        needsUpdate = true
      }
      
      if (!room.due_date && room.status === 'occupied') {
        updates.due_date = calculateDueDate(null)
        needsUpdate = true
      }
      
      if (needsUpdate) {
        await api.updateRoom(room.id, updates)
      }
    }
    
    for (const tenant of tenants) {
      const updates = {}
      let needsUpdate = false
      
      if (tenant.total_paid === undefined) {
        updates.total_paid = 0
        needsUpdate = true
      }
      
      if (!tenant.room_number && tenant.room_id) {
        const room = rooms.find(r => r.id === tenant.room_id)
        if (room) {
          updates.room_number = room.number
          needsUpdate = true
        }
      }
      
      if (needsUpdate) {
        await api.updateTenant(tenant.id, updates)
      }
    }
    
    return { roomsUpdated: rooms.length, tenantsUpdated: tenants.length }
  } catch (error) {
    console.error('Error migrating existing data:', error)
    throw error
  }
}
