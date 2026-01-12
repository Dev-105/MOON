 
<?php
include_once __DIR__ . '/../config/db.php';

class CandidatureModel
{
    public static function all($etudiant_id = null, $offre_id = null, $statut = null)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_candidatures(NULL, ?, ?, ?)");
        $stmt->execute([$etudiant_id, $offre_id, $statut]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public static function find($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_candidatures(?, NULL, NULL, NULL)");
        $stmt->execute([$id]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public static function create(
        $etudiant_id,
        $offre_id,
        $statut = 'en_attente'
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL insert_candidature(?, ?, ?)
        ");
        return $stmt->execute([
            $etudiant_id,
            $offre_id,
            $statut
        ]) ? true : false;
    }

    public static function updateStatus($id, $statut)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL update_candidature(?, ?)");
        return $stmt->execute([$id, $statut]);
    }

    public static function delete($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL delete_candidature(?)");
        return $stmt->execute([$id]);
    }

    public static function getByStudent($etudiant_id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL get_candidatures_etudiant(?)");
        $stmt->execute([$etudiant_id]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public static function getByOffer($offre_id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL get_candidatures_offre(?)");
        $stmt->execute([$offre_id]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}
?>