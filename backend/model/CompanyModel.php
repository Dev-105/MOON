 
<?php
include_once __DIR__ . '/../config/db.php';

class CompanyModel
{
    public static function all($search = null)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_entreprises(NULL, ?)");
        $stmt->execute([$search]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public static function find($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_entreprises(?, NULL)");
        $stmt->execute([$id]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public static function create(
        $nom,
        $email,
        $password,
        $phone = null,
        $ville = null,
        $description = null
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL insert_entreprise(?, ?, ?, ?, ?, ?)
        ");
        return $stmt->execute([
            $nom,
            $email,
            $password,
            $phone,
            $ville,
            $description
        ]) ? true : false;
    }

    public static function update(
        $id,
        $nom = null,
        $email = null,
        $password = null,
        $phone = null,
        $ville = null,
        $description = null
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL update_entreprise(?, ?, ?, ?, ?, ?, ?)
        ");
        return $stmt->execute([
            $id,
            $nom,
            $email,
            $password,
            $phone,
            $ville,
            $description
        ]);
    }

    public static function delete($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL delete_entreprise(?)");
        return $stmt->execute([$id]);
    }
}
?>