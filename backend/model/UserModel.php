 
<?php
include_once __DIR__ . '/../config/db.php';

class UserModel
{
    public static function all($role = null, $search = null)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_utilisateurs(NULL, ?, ?)");
        $stmt->execute([$role, $search]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public static function find($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_utilisateurs(?, NULL, NULL)");
        $stmt->execute([$id]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public static function create(
        $first_name,
        $last_name,
        $email,
        $password,
        $role = 'etudiant',
        $phone = null,
        $ville = null
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL insert_utilisateur(?, ?, ?, ?, ?, ?, ?)
        ");
        return $stmt->execute([
            $first_name,
            $last_name,
            $email,
            $password,
            $role,
            $phone,
            $ville
        ]) ? true : false;
    }

    public static function update(
        $id,
        $first_name = null,
        $last_name = null,
        $email = null,
        $password = null,
        $role = null,
        $phone = null,
        $ville = null
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL update_utilisateur(?, ?, ?, ?, ?, ?, ?, ?)
        ");
        return $stmt->execute([
            $id,
            $first_name,
            $last_name,
            $email,
            $password,
            $role,
            $phone,
            $ville
        ]);
    }

    public static function delete($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL delete_utilisateur(?)");
        return $stmt->execute([$id]);
    }

    public static function auth($email, $password)
    {
        $db = DB::IN();
        
        // Check in utilisateurs table
        $stmt = $db->prepare("SELECT * FROM utilisateurs WHERE email = ?");
        $stmt->execute([$email]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user && password_verify($password, $user['password'])) {
            return $user;
        }

        // Check in entreprises table
        $stmt = $db->prepare("SELECT * FROM entreprises WHERE email = ?");
        $stmt->execute([$email]);
        $company = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($company && password_verify($password, $company['password'])) {
            // Add role to company for consistency
            $company['role'] = 'entreprise';
            return $company;
        }

        return false;
    }

    // Get users by role
    public static function getByRole($role)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_utilisateurs(NULL, ?, NULL)");
        $stmt->execute([$role]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}