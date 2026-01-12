<?php
require_once __DIR__ . '/../model/UserModel.php';

class UserController {
    // Get all users
    public static function index() {
        $role = $_GET['role'] ?? null;
        $search = $_GET['search'] ?? null;
        
        return json_encode([
            'status' => 'success',
            'data' => UserModel::all($role, $search)
        ]);
    }

    // Get one user
    public static function show($id) {
        $user = UserModel::find($id);
        if ($user) {
            unset($user['password']);
            return json_encode(['status'=>'success','data'=>$user]);
        } else {
            return json_encode(['status'=>'error','message'=>'User not found']);
        }
    }

    // Create user
    public static function store(
        $first_name,
        $last_name,
        $email,
        $password,
        $role = 'etudiant',
        $phone = null,
        $ville = null
    ) {
        // Hash password
        $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
        
        $result = UserModel::create(
            $first_name,
            $last_name,
            $email,
            $hashedPassword,
            $role,
            $phone,
            $ville
        );

        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'User created' : 'Failed to create user'
        ]);
    }

    // Update user
    public static function edit(
        $id,
        $first_name = null,
        $last_name = null,
        $email = null,
        $password = null,
        $role = null,
        $phone = null,
        $ville = null
    ) {
        // Hash password if provided
        if ($password) {
            $password = password_hash($password, PASSWORD_DEFAULT);
        }
        
        $result = UserModel::update(
            $id,
            $first_name,
            $last_name,
            $email,
            $password,
            $role,
            $phone,
            $ville
        );

        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'User updated' : 'Failed to update user'
        ]);
    }

    // Delete user
    public static function destroy($id) {
        $result = UserModel::delete($id);

        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'User deleted' : 'Failed to delete user'
        ]);
    }

    // Authenticate user
    public static function login($email, $password) {
        $user = UserModel::auth($email, $password);
        if ($user) {
            // Remove password from response
            unset($user['password']);

            // If this is a company (entreprise), fetch full company record to ensure all fields are present
            if (isset($user['role']) && $user['role'] === 'entreprise') {
                require_once __DIR__ . '/../model/CompanyModel.php';
                $companyFull = CompanyModel::find($user['id'] ?? null);
                if ($companyFull) {
                    unset($companyFull['password']);
                    // Ensure role is explicit
                    $companyFull['role'] = 'entreprise';
                    return json_encode(['status' => 'success', 'data' => $companyFull]);
                }
            }

            // If this is a normal user (student/supervisor/admin), fetch full user record
            if (isset($user['id'])) {
                $userFull = UserModel::find($user['id']);
                if ($userFull) {
                    unset($userFull['password']);
                    return json_encode(['status'=>'success','data'=>$userFull]);
                }
            }

            // Fallback: return whatever we have
            return json_encode(['status'=>'success','data'=>$user]);
        } else {
            return json_encode(['status'=>'error','message'=>'Invalid credentials']);
        }
    }

    // Get users by role
    public static function getByRole($role) {
        $users = UserModel::getByRole($role);
        // Remove passwords from all users
        foreach ($users as &$user) {
            unset($user['password']);
        }
        return json_encode(['status'=>'success','data'=>$users]);
    }
}
?>