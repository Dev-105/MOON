 
<?php
include_once __DIR__ . '/../config/db.php';

class RapportModel
{
    public static function all($stage_id = null)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_rapports(NULL, ?)");
        $stmt->execute([$stage_id]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public static function find($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_rapports(?, NULL)");
        $stmt->execute([$id]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public static function create(
        $stage_id,
        $fichier
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL insert_rapport(?, ?)
        ");
        return $stmt->execute([
            $stage_id,
            $fichier
        ]) ? true : false;
    }

    public static function update(
        $id,
        $fichier = null
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL update_rapport(?, ?)
        ");
        return $stmt->execute([
            $id,
            $fichier
        ]);
    }

    public static function delete($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL delete_rapport(?)");
        return $stmt->execute([$id]);
    }
}
?>