 
<?php
include_once __DIR__ . '/../config/db.php';

class LogModel
{
    public static function all($utilisateur_id = null, $date_debut = null, $date_fin = null)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_logs_systeme(NULL, ?, ?, ?)");
        $stmt->execute([$utilisateur_id, $date_debut, $date_fin]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public static function create(
        $utilisateur_id = null,
        $action
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL insert_log_systeme(?, ?)
        ");
        return $stmt->execute([
            $utilisateur_id,
            $action
        ]) ? true : false;
    }

    public static function delete($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL delete_log_systeme(?)");
        return $stmt->execute([$id]);
    }

    public static function getStatistics()
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL get_statistiques()");
        $stmt->execute();
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
}
?>