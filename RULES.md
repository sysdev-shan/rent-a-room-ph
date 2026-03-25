# Development Rules - Rent a Room PH

**READ THIS FILE BEFORE MAKING ANY CHANGES TO THE CODEBASE**

---

## 1. DATA UPDATE RULES (CRITICAL)

### When Creating a Room
- [ ] Set `status` to `'vacant'` (default)
- [ ] Set `payment_status` to `'pending'`
- [ ] Clear any existing tenant fields
- [ ] Add to activity feed

### When Creating a Tenant
- [ ] Store `room_number` field (populated from selected room)
- [ ] Set `total_paid` to `0`
- [ ] If room assigned:
  - Update room: `status` → `'occupied'`
  - Update room: `tenant_id` → tenant.id
  - Update room: `tenant_name` → tenant.name
- [ ] Create notification for new tenant
- [ ] Add to activity feed

### When Updating a Tenant (room assignment changed)
- [ ] Update tenant's `room_number` field
- [ ] If moving to new room:
  - Old room: `status` → `'vacant'`, clear `tenant_id`, `tenant_name`
  - New room: `status` → `'occupied'`, set `tenant_id`, `tenant_name`
- [ ] Create notification if room changed

### When Deleting a Tenant
- [ ] Update room: `status` → `'vacant'`, clear `tenant_id`, `tenant_name`, reset `payment_status` → `'pending'`
- [ ] Create notification for tenant removed
- [ ] Add to activity feed

### When Creating a Payment
- [ ] Auto-link: `tenant_id`, `tenant_name`, `room_id`, `room_number`
- [ ] Auto-fill: `amount` from tenant's `monthly_rate`
- [ ] Auto-fill: `due_date` calculated from tenant's `move_in_date` (same day each month)
- [ ] Set `status` to `'paid'` immediately
- [ ] Set `paid_date` to current date
- [ ] Set `month` to current month (YYYY-MM format)
- [ ] Update room: `payment_status` → `'paid'`, `last_payment_date`, `last_payment_amount`
- [ ] Update tenant: `last_payment_date`, `last_payment_amount`, increment `total_paid`
- [ ] Create notification for payment received
- [ ] Add to activity feed

### When Updating a Payment (status change)
- [ ] If status changed to `'paid'`:
  - Update room: `payment_status` → `'paid'`
  - Update tenant: `last_payment_date`, increment `total_paid`
  - Create notification
- [ ] If status changed from `'paid'`:
  - Update room: `payment_status` → `'pending'`
  - Create notification

### When Deleting a Payment
- [ ] Update room: reset `payment_status` based on remaining payments
- [ ] Update tenant: recalculate `total_paid`

---

## 2. DATA MODEL SCHEMA

### Rooms Collection
```
{
  id: string,
  number: string (required, unique),
  type: 'studio' | '1bedroom' | '2bedroom',
  rent_price: number,
  status: 'vacant' | 'occupied' | 'maintenance',
  payment_status: 'pending' | 'paid',
  tenant_id: string | null,
  tenant_name: string | null,
  room_number: string (for display),
  last_payment_date: string | null,
  last_payment_amount: number | null,
  due_date: string | null,
  created_at: string (ISO date)
}
```

### Tenants Collection
```
{
  id: string,
  name: string (required),
  email: string,
  phone: string,
  room_id: string | null,
  room_number: string | null,
  move_in_date: string | null,
  monthly_rate: number,
  deposit_amount: number,
  emergency_contact: string,
  notes: string,
  total_paid: number,
  last_payment_date: string | null,
  last_payment_amount: number | null,
  created_at: string (ISO date)
}
```

### Payments Collection
```
{
  id: string,
  tenant_id: string,
  tenant_name: string,
  room_id: string,
  room_number: string,
  amount: number,
  type: 'rent' | 'electricity' | 'water' | 'other',
  status: 'pending' | 'paid' | 'overdue' | 'deleted',
  due_date: string,
  paid_date: string | null,
  payment_method: 'cash' | 'gcash' | 'bank_transfer' | 'online',
  month: string (YYYY-MM),
  notes: string,
  created_at: string (ISO date)
}
```

### Notifications Collection
```
{
  id: string,
  type: 'payment' | 'tenant' | 'room' | 'maintenance',
  title: string,
  message: string,
  icon: string,
  read: boolean,
  created_at: string (ISO date)
}
```

### Activities Collection
```
{
  id: string,
  type: 'payment' | 'tenant' | 'room',
  title: string,
  description: string,
  icon: string,
  color: string,
  timestamp: string (ISO date)
}
```

### User Profiles Collection
```
{
  id: string (same as Firebase UID),
  avatar: string (base64 or URL),
  name: string,
  email: string,
  phone: string,
  address: string,
  created_at: string (ISO date),
  updated_at: string (ISO date)
}
```

---

## 3. FIREBASE CASCADE FUNCTIONS

Always use cascade functions for data operations:

### In `cascadeService.js`
- `cascadeOnTenantCreated(api, tenantData, roomId)` - Creates tenant with all linked updates
- `cascadeOnTenantUpdated(api, tenantId, oldRoomId, newRoomId, data)` - Updates tenant with room changes
- `cascadeOnTenantDeleted(api, tenantId, roomId)` - Deletes tenant and frees room
- `cascadeOnPaymentCreated(api, paymentData, tenant, room)` - Creates payment with all updates
- `cascadeOnPaymentUpdated(api, paymentId, oldData, newData)` - Updates payment with status changes
- `cascadeOnRoomCreated(api, roomData)` - Creates room with defaults
- `cascadeOnRoomUpdated(api, roomId, oldData, newData)` - Updates room with status changes
- `markOverduePayments(api)` - Auto-marks overdue payments

### In `firebaseClient.js`
- `createTenantWithCascade(data, roomId)` - Use for tenant creation
- `updateTenantWithCascade(tenantId, data, oldRoomId, newRoomId)` - Use for tenant updates
- `deleteTenantWithCascade(tenantId, roomId)` - Use for tenant deletion
- `createPaymentAutoLinked(tenantId, data)` - Use for payment creation
- `updatePaymentWithCascade(paymentId, data)` - Use for payment updates
- `markRoomPaidWithCascade(roomId, paymentData)` - Use for marking room as paid

---

## 4. UI COMPONENT RULES

### Page State Management
- [ ] Use `useState` for local component state
- [ ] Use `useEffect` for data fetching on mount
- [ ] Call `loadData()` after any CRUD operation to refresh
- [ ] Add loading states with `isLoading` or `saving` states
- [ ] Use try/catch for all async operations

### Forms
- [ ] Always validate input before submission
- [ ] Clear form data after successful submission
- [ ] Close modal after successful submission
- [ ] Show success/error toast messages

### Auto-population
- [ ] When selecting a tenant in Payments, auto-fill:
  - Room number
  - Amount (from tenant's monthly_rate)
  - Due date (from tenant's move_in_date)

### Refresh Triggers
- [ ] Dashboard: Refresh on tab visibility change (`document.visibilitychange`)
- [ ] All pages: Refresh after create/update/delete operations
- [ ] Payments: Check for overdue payments on mount

---

## 5. ERROR HANDLING

### API Functions
```javascript
async function apiCall() {
  try {
    // API call
  } catch (error) {
    console.error('Error description:', error)
    throw error // or return fallback
  }
}
```

### UI Components
```javascript
try {
  // Operation
  success('Success message')
} catch (err) {
  error(err.message || 'Error message')
}
```

### Null/Undefined Checks
- [ ] Always check for `room?.number` not `room.number`
- [ ] Use fallback values: `tenant.room_number || 'N/A'`
- [ ] Use optional chaining: `data?.property?.nested`

---

## 6. NAMING CONVENTIONS

### Functions
- `handle[Action]` - Event handlers (e.g., `handleSubmit`, `handleDelete`)
- `fetch[Data]` - Data fetching functions (e.g., `fetchTenants`)
- `load[Data]` - Page data loading (e.g., `loadDashboardData`)
- `cascadeOn[Entity][Action]` - Cascade update functions
- `get[Data]` - Getter functions

### State Variables
- `is[State]` - Boolean states (e.g., `isLoading`, `isModalOpen`)
- `set[State]` - Setter functions
- `[data]List` / `[data]s` - Arrays (e.g., `tenants`, `payments`)
- `[data]Stats` - Summary objects

### Firebase Collections
- Use lowercase plural: `rooms`, `tenants`, `payments`
- Use `user_profiles` (underscore) for user-specific data

---

## 7. FILE ORGANIZATION

### Services Layer (`src/services/`)
- `firebase.js` - Firebase initialization and exports
- `authService.js` - Authentication functions
- `databaseService.js` - Direct Firestore CRUD operations
- `cascadeService.js` - Complex multi-collection updates

### API Layer (`src/api/`)
- `firebaseClient.js` - Main API client using cascade functions
- `index.js` - Export `getApi()`

### Pages (`src/pages/`)
- One file per route
- Import UI components from `src/components/ui/`
- Import services via `getApi()` from `src/api`

### Components (`src/components/`)
- `layout/` - Layout components (Sidebar, TopNav, BottomNav)
- `ui/` - Reusable UI components (Card, Button, Modal, etc.)

---

## 8. TESTING RULES

### Before Modifying Any Function
1. Read the existing implementation
2. Understand the data flow
3. Check if cascade updates are needed
4. Add/update tests

### Required Test Coverage
- All cascade functions
- API client methods
- Data transformation functions
- Edge cases (null values, empty arrays)

---

## 9. SECURITY RULES

### Authentication
- Never store passwords locally
- Use Firebase Auth for all authentication
- Re-authenticate before sensitive operations (password change)

### Data Access
- All Firestore operations go through `databaseService.js`
- Never access Firestore directly in components
- Use API client for all data operations

### User Data
- Store user preferences in `user_profiles` collection
- Use Firebase UID as document ID
- Never expose sensitive data in localStorage

---

## 10. COMMON MISTAKES TO AVOID

### ❌ DON'T DO THIS
```javascript
// Direct Firestore access in component
import { doc, updateDoc } from './firebase'
await updateDoc(doc(db, 'rooms', roomId), { status: 'occupied' })

// Missing cascade updates
await api.createTenant(data)
await api.updateRoom(roomId, { status: 'occupied' }) // FORGOT TO LINK TENANT!

// Not storing room_number on tenant
await api.createTenant({ name: 'John', room_id: roomId })
// Should be: { name: 'John', room_id: roomId, room_number: '101' }
```

### ✅ DO THIS
```javascript
// Use cascade function
await api.createTenantWithCascade(data, roomId)

// Verify cascade updates happen
// Tenant created → Room updated → Notification created → Activity added
```

---

## 11. QUICK REFERENCE CHECKLIST

Before any create/update/delete operation, verify:

- [ ] Does this affect other collections?
- [ ] Are cascade functions available?
- [ ] Should notifications be created?
- [ ] Should activity be logged?
- [ ] Are all required fields populated?
- [ ] Are there null checks where needed?
- [ ] Is error handling in place?

---

## 12. DEBUGGING TIPS

### Check Firebase Console
- Verify data in Firestore matches expectations
- Check collection names match code

### Check Browser Console
- Look for cascade service errors
- Verify API calls return expected data

### Common Issues
- **Data not showing**: Check if `room_number` is populated
- **Room status wrong**: Check cascade functions are called
- **Payment not linked**: Check `tenant_id` and `room_id` are set

---

## 13. UPDATE THIS FILE

When adding new features or patterns:
1. Update the data schemas
2. Add cascade function rules
3. Update naming conventions
4. Document common mistakes
5. Add debugging tips

---

**Last Updated:** March 2026
**Version:** 1.0
