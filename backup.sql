-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: hospital
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `admision`
--

DROP TABLE IF EXISTS `admision`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admision` (
  `id_admision` int NOT NULL AUTO_INCREMENT,
  `id_paciente` int NOT NULL,
  `id_tipo_admision` int NOT NULL,
  `fecha_admision` datetime NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_admision`),
  KEY `id_tipo_admision` (`id_tipo_admision`),
  KEY `admision_ibfk_1` (`id_paciente`),
  CONSTRAINT `admision_ibfk_1` FOREIGN KEY (`id_paciente`) REFERENCES `paciente` (`id_paciente`) ON DELETE RESTRICT,
  CONSTRAINT `admision_ibfk_2` FOREIGN KEY (`id_tipo_admision`) REFERENCES `tipo_admision` (`id_tipo_admision`)
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admision`
--

LOCK TABLES `admision` WRITE;
/*!40000 ALTER TABLE `admision` DISABLE KEYS */;
INSERT INTO `admision` VALUES (2,5,1,'2026-12-03 03:00:00',1),(8,16,1,'2026-12-06 03:00:00',1),(15,16,1,'2026-12-02 18:50:00',0),(16,6,1,'2026-12-10 19:40:37',1),(17,16,1,'2026-12-10 23:58:00',1);
/*!40000 ALTER TABLE `admision` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ala`
--

DROP TABLE IF EXISTS `ala`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ala` (
  `id_ala` int NOT NULL AUTO_INCREMENT,
  `nombre_ala` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_ala`),
  UNIQUE KEY `uq_ala_nombre` (`nombre_ala`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ala`
--

LOCK TABLES `ala` WRITE;
/*!40000 ALTER TABLE `ala` DISABLE KEYS */;
INSERT INTO `ala` VALUES (1,'Cuidados Intermedios'),(2,'Rehabilitacion'),(3,'Terapia Intensiva'),(4,'Unidad de Emergencias');
/*!40000 ALTER TABLE `ala` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `alergia`
--

DROP TABLE IF EXISTS `alergia`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `alergia` (
  `id_alergia` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tipo` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_alergia`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `alergia`
--

LOCK TABLES `alergia` WRITE;
/*!40000 ALTER TABLE `alergia` DISABLE KEYS */;
INSERT INTO `alergia` VALUES (1,'Penicilina','Medicamentosa',1),(2,'Amoxicilina','Medicamentosa',1),(3,'Cefalosporinas','Medicamentosa',1),(4,'Sulfonamidas','Medicamentosa',1),(5,'Aspirina / AINEs','Medicamentosa',1),(6,'Codeína','Medicamentosa',1),(7,'Morfina','Medicamentosa',1),(8,'Yodo / Contraste yodado','Medicamentosa',1),(9,'Anestésicos locales','Medicamentosa',1),(10,'Látex','Ambiental',1),(11,'Mariscos','Alimentaria',1),(12,'Frutos secos','Alimentaria',1),(13,'Lácteos','Alimentaria',1),(14,'Polen','Ambiental',1),(15,'Ácaros','Ambiental',1);
/*!40000 ALTER TABLE `alergia` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `antecedente`
--

DROP TABLE IF EXISTS `antecedente`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `antecedente` (
  `id_antecedente` int NOT NULL AUTO_INCREMENT,
  `id_paciente` int NOT NULL,
  `tipo` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fecha` datetime DEFAULT NULL,
  `observaciones` text COLLATE utf8mb4_unicode_ci,
  `id_enfermero` int DEFAULT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  `fecha_registro` datetime NOT NULL,
  `id_diagnostico` int NOT NULL,
  PRIMARY KEY (`id_antecedente`),
  KEY `id_enfermero` (`id_enfermero`),
  KEY `antecedente_ibfk_1` (`id_paciente`),
  KEY `fk_antecedente_id_diagnostico` (`id_diagnostico`),
  CONSTRAINT `antecedente_ibfk_1` FOREIGN KEY (`id_paciente`) REFERENCES `paciente` (`id_paciente`) ON DELETE RESTRICT,
  CONSTRAINT `antecedente_ibfk_2` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`) ON DELETE SET NULL,
  CONSTRAINT `fk_antecedente_id_diagnostico` FOREIGN KEY (`id_diagnostico`) REFERENCES `diagnostico` (`id_diagnostico`) ON DELETE RESTRICT,
  CONSTRAINT `chk_antecedente_tipo` CHECK ((`tipo` in (_utf8mb4'Enfermedad',_utf8mb4'Cirugía',_utf8mb4'Otro')))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `antecedente`
--

LOCK TABLES `antecedente` WRITE;
/*!40000 ALTER TABLE `antecedente` DISABLE KEYS */;
/*!40000 ALTER TABLE `antecedente` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `antecedente_familiar`
--

DROP TABLE IF EXISTS `antecedente_familiar`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `antecedente_familiar` (
  `id_antecedente_familiar` int NOT NULL AUTO_INCREMENT,
  `id_paciente` int NOT NULL,
  `observaciones` text COLLATE utf8mb4_unicode_ci,
  `id_enfermero` int DEFAULT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  `fecha_registro` datetime NOT NULL,
  `id_parentesco` int NOT NULL,
  `id_diagnostico` int NOT NULL,
  PRIMARY KEY (`id_antecedente_familiar`),
  KEY `id_enfermero` (`id_enfermero`),
  KEY `antecedente_familiar_ibfk_1` (`id_paciente`),
  KEY `fk_antecedente_familiar_id_parentesco` (`id_parentesco`),
  KEY `fk_antecedente_familiar_id_diagnostico` (`id_diagnostico`),
  CONSTRAINT `antecedente_familiar_ibfk_1` FOREIGN KEY (`id_paciente`) REFERENCES `paciente` (`id_paciente`) ON DELETE RESTRICT,
  CONSTRAINT `antecedente_familiar_ibfk_2` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`) ON DELETE SET NULL,
  CONSTRAINT `fk_antecedente_familiar_id_diagnostico` FOREIGN KEY (`id_diagnostico`) REFERENCES `diagnostico` (`id_diagnostico`) ON DELETE RESTRICT,
  CONSTRAINT `fk_antecedente_familiar_id_parentesco` FOREIGN KEY (`id_parentesco`) REFERENCES `parentesco` (`id_parentesco`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `antecedente_familiar`
--

LOCK TABLES `antecedente_familiar` WRITE;
/*!40000 ALTER TABLE `antecedente_familiar` DISABLE KEYS */;
/*!40000 ALTER TABLE `antecedente_familiar` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `asignacion_cama`
--

DROP TABLE IF EXISTS `asignacion_cama`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `asignacion_cama` (
  `id_asignacion` int NOT NULL AUTO_INCREMENT,
  `id_internacion` int NOT NULL,
  `id_cama` int NOT NULL,
  PRIMARY KEY (`id_asignacion`),
  UNIQUE KEY `asignacion_cama_id_internacion` (`id_internacion`),
  KEY `id_cama` (`id_cama`),
  CONSTRAINT `asignacion_cama_ibfk_1` FOREIGN KEY (`id_internacion`) REFERENCES `internacion` (`id_internacion`) ON DELETE CASCADE,
  CONSTRAINT `asignacion_cama_ibfk_2` FOREIGN KEY (`id_cama`) REFERENCES `cama` (`id_cama`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `asignacion_cama`
--

LOCK TABLES `asignacion_cama` WRITE;
/*!40000 ALTER TABLE `asignacion_cama` DISABLE KEYS */;
INSERT INTO `asignacion_cama` VALUES (2,2,1),(5,5,3),(10,12,1),(11,13,4);
/*!40000 ALTER TABLE `asignacion_cama` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `asignacion_cama_historial`
--

DROP TABLE IF EXISTS `asignacion_cama_historial`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `asignacion_cama_historial` (
  `id_historial` int NOT NULL AUTO_INCREMENT,
  `id_internacion` int NOT NULL,
  `id_cama` int NOT NULL,
  `fecha_desde` datetime NOT NULL,
  `fecha_hasta` datetime DEFAULT NULL,
  `motivo` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id_historial`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `asignacion_cama_historial`
--

LOCK TABLES `asignacion_cama_historial` WRITE;
/*!40000 ALTER TABLE `asignacion_cama_historial` DISABLE KEYS */;
INSERT INTO `asignacion_cama_historial` VALUES (1,13,4,'2026-12-11 00:30:34',NULL,'ingreso');
/*!40000 ALTER TABLE `asignacion_cama_historial` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cama`
--

DROP TABLE IF EXISTS `cama`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cama` (
  `id_cama` int NOT NULL AUTO_INCREMENT,
  `id_habitacion` int NOT NULL,
  `numero_cama` int NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  `higiene` tinyint(1) NOT NULL DEFAULT '1',
  `id_usuario_higiene` int DEFAULT NULL,
  `fecha_higiene` datetime DEFAULT NULL,
  PRIMARY KEY (`id_cama`),
  UNIQUE KEY `uq_cama_habitacion_numero` (`id_habitacion`,`numero_cama`),
  CONSTRAINT `cama_ibfk_1` FOREIGN KEY (`id_habitacion`) REFERENCES `habitacion` (`id_habitacion`) ON DELETE RESTRICT,
  CONSTRAINT `chk_cama_numero` CHECK ((`numero_cama` in (1,2)))
) ENGINE=InnoDB AUTO_INCREMENT=81 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cama`
--

LOCK TABLES `cama` WRITE;
/*!40000 ALTER TABLE `cama` DISABLE KEYS */;
INSERT INTO `cama` VALUES (1,1,1,0,1,NULL,NULL),(2,1,2,1,1,NULL,NULL),(3,2,1,1,1,3,'2026-12-11 00:32:48'),(4,2,2,0,1,NULL,NULL),(5,3,1,1,1,NULL,NULL),(6,3,2,1,1,NULL,NULL),(7,4,1,1,1,NULL,NULL),(8,4,2,1,1,NULL,NULL),(9,5,1,1,1,NULL,NULL),(10,5,2,1,1,NULL,NULL),(11,6,1,1,1,NULL,NULL),(12,6,2,1,1,NULL,NULL),(13,7,1,1,1,NULL,NULL),(14,7,2,1,1,NULL,NULL),(15,8,1,1,1,NULL,NULL),(16,8,2,1,1,NULL,NULL),(17,9,1,1,1,NULL,NULL),(18,9,2,1,1,NULL,NULL),(19,10,1,1,1,NULL,NULL),(20,10,2,1,1,NULL,NULL),(21,11,1,1,1,NULL,NULL),(22,11,2,1,1,NULL,NULL),(23,12,1,1,1,NULL,NULL),(24,12,2,1,1,NULL,NULL),(25,13,1,1,1,NULL,NULL),(26,13,2,1,1,NULL,NULL),(27,14,1,1,1,NULL,NULL),(28,14,2,1,1,NULL,NULL),(29,15,1,1,1,NULL,NULL),(30,15,2,1,1,NULL,NULL),(31,16,1,1,1,NULL,NULL),(32,16,2,1,1,NULL,NULL),(33,17,1,1,1,NULL,NULL),(34,17,2,1,1,NULL,NULL),(35,18,1,1,1,NULL,NULL),(36,18,2,1,1,NULL,NULL),(37,19,1,1,1,NULL,NULL),(38,19,2,1,1,NULL,NULL),(39,20,1,1,1,NULL,NULL),(40,20,2,1,1,NULL,NULL),(41,21,1,1,1,NULL,NULL),(42,21,2,1,1,NULL,NULL),(43,22,1,1,1,NULL,NULL),(44,22,2,1,1,NULL,NULL),(45,23,1,1,1,NULL,NULL),(46,23,2,1,1,NULL,NULL),(47,24,1,1,1,NULL,NULL),(48,24,2,1,1,NULL,NULL),(49,25,1,1,1,NULL,NULL),(50,25,2,1,1,NULL,NULL),(51,26,1,1,1,NULL,NULL),(52,26,2,1,1,NULL,NULL),(53,27,1,1,1,NULL,NULL),(54,27,2,1,1,NULL,NULL),(55,28,1,1,1,NULL,NULL),(56,28,2,1,1,NULL,NULL),(57,29,1,1,1,NULL,NULL),(58,29,2,1,1,NULL,NULL),(59,30,1,1,1,NULL,NULL),(60,30,2,1,1,NULL,NULL),(61,31,1,1,1,NULL,NULL),(62,31,2,1,1,NULL,NULL),(63,32,1,1,1,NULL,NULL),(64,32,2,1,1,NULL,NULL),(65,33,1,1,1,NULL,NULL),(66,33,2,1,1,NULL,NULL),(67,34,1,1,1,NULL,NULL),(68,34,2,1,1,NULL,NULL),(69,35,1,1,1,NULL,NULL),(70,35,2,1,1,NULL,NULL),(71,36,1,1,1,NULL,NULL),(72,36,2,1,1,NULL,NULL),(73,37,1,1,1,NULL,NULL),(74,37,2,1,1,NULL,NULL),(75,38,1,1,1,NULL,NULL),(76,38,2,1,1,NULL,NULL),(77,39,1,1,1,NULL,NULL),(78,39,2,1,1,NULL,NULL),(79,40,1,1,1,NULL,NULL),(80,40,2,1,1,NULL,NULL);
/*!40000 ALTER TABLE `cama` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `contacto_emergencia`
--

DROP TABLE IF EXISTS `contacto_emergencia`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `contacto_emergencia` (
  `id_contacto` int NOT NULL AUTO_INCREMENT,
  `id_paciente` int NOT NULL,
  `nombre_contacto` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `telefono` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `id_parentesco` int NOT NULL,
  PRIMARY KEY (`id_contacto`),
  KEY `contacto_emergencia_ibfk_1` (`id_paciente`),
  KEY `fk_contacto_emergencia_id_parentesco` (`id_parentesco`),
  CONSTRAINT `contacto_emergencia_ibfk_1` FOREIGN KEY (`id_paciente`) REFERENCES `paciente` (`id_paciente`) ON DELETE RESTRICT,
  CONSTRAINT `fk_contacto_emergencia_id_parentesco` FOREIGN KEY (`id_parentesco`) REFERENCES `parentesco` (`id_parentesco`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `contacto_emergencia`
--

LOCK TABLES `contacto_emergencia` WRITE;
/*!40000 ALTER TABLE `contacto_emergencia` DISABLE KEYS */;
INSERT INTO `contacto_emergencia` VALUES (5,16,'Laura','2665334455',1);
/*!40000 ALTER TABLE `contacto_emergencia` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cuidado_paciente`
--

DROP TABLE IF EXISTS `cuidado_paciente`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cuidado_paciente` (
  `id_cuidado_paciente` int NOT NULL AUTO_INCREMENT,
  `descripcion` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_cuidado_paciente`),
  UNIQUE KEY `uq_cuidado_descripcion` (`descripcion`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cuidado_paciente`
--

LOCK TABLES `cuidado_paciente` WRITE;
/*!40000 ALTER TABLE `cuidado_paciente` DISABLE KEYS */;
INSERT INTO `cuidado_paciente` VALUES (2,'Administración de medicación'),(6,'Control de glucemia'),(8,'Control de ingesta y diuresis'),(1,'Control de signos vitales'),(4,'Curaciones y control de heridas'),(3,'Higiene y confort del paciente'),(7,'Movilización y cambios de posición'),(5,'Oxigenoterapia');
/*!40000 ALTER TABLE `cuidado_paciente` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `diagnostico`
--

DROP TABLE IF EXISTS `diagnostico`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `diagnostico` (
  `id_diagnostico` int NOT NULL AUTO_INCREMENT,
  `descripcion` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_diagnostico`),
  UNIQUE KEY `uq_diagnostico_descripcion` (`descripcion`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `diagnostico`
--

LOCK TABLES `diagnostico` WRITE;
/*!40000 ALTER TABLE `diagnostico` DISABLE KEYS */;
INSERT INTO `diagnostico` VALUES (2,'asdasdasd'),(9,'herida lazerante en el brazo derecho..'),(8,'paciente con fiebre y dolor de cabeza..'),(7,'paciente con mucha fiabre..'),(6,'sigue con dolor de cabeza');
/*!40000 ALTER TABLE `diagnostico` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `enfermero`
--

DROP TABLE IF EXISTS `enfermero`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `enfermero` (
  `id_enfermero` int NOT NULL AUTO_INCREMENT,
  `nro_matricula` int NOT NULL,
  `nombre` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `apellido` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `documento` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `celular` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_enfermero`),
  UNIQUE KEY `nro_matricula` (`nro_matricula`),
  UNIQUE KEY `uq_enfermero_documento` (`documento`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `enfermero`
--

LOCK TABLES `enfermero` WRITE;
/*!40000 ALTER TABLE `enfermero` DISABLE KEYS */;
INSERT INTO `enfermero` VALUES (1,2001,'María','Gómez','30222333','3815552345',1);
/*!40000 ALTER TABLE `enfermero` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `especializacion`
--

DROP TABLE IF EXISTS `especializacion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `especializacion` (
  `id_especializacion` int NOT NULL AUTO_INCREMENT,
  `nombre_especializacion` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_especializacion`),
  UNIQUE KEY `uq_especializacion_nombre` (`nombre_especializacion`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `especializacion`
--

LOCK TABLES `especializacion` WRITE;
/*!40000 ALTER TABLE `especializacion` DISABLE KEYS */;
INSERT INTO `especializacion` VALUES (1,'Clínica Médica');
/*!40000 ALTER TABLE `especializacion` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `estudio`
--

DROP TABLE IF EXISTS `estudio`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `estudio` (
  `id_estudio` int NOT NULL AUTO_INCREMENT,
  `id_internacion` int NOT NULL,
  `id_tipo_estudio` int NOT NULL,
  `id_medico` int NOT NULL,
  `descripcion` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `resultado` text COLLATE utf8mb4_unicode_ci,
  `estado` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'solicitado',
  `fecha_solicitud` datetime NOT NULL,
  `fecha_resultado` datetime DEFAULT NULL,
  `motivo_anulacion` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fecha_anulacion` datetime DEFAULT NULL,
  `id_usuario_anulacion` int DEFAULT NULL,
  PRIMARY KEY (`id_estudio`),
  KEY `estudio_ibfk_2` (`id_tipo_estudio`),
  KEY `estudio_ibfk_3` (`id_medico`),
  KEY `estudio_ibfk_1` (`id_internacion`),
  CONSTRAINT `estudio_ibfk_1` FOREIGN KEY (`id_internacion`) REFERENCES `internacion` (`id_internacion`) ON DELETE RESTRICT,
  CONSTRAINT `estudio_ibfk_2` FOREIGN KEY (`id_tipo_estudio`) REFERENCES `tipo_estudio` (`id_tipo_estudio`) ON DELETE RESTRICT,
  CONSTRAINT `estudio_ibfk_3` FOREIGN KEY (`id_medico`) REFERENCES `medico` (`id_medico`) ON DELETE RESTRICT,
  CONSTRAINT `chk_estudio_estado` CHECK ((`estado` in (_utf8mb4'solicitado',_utf8mb4'realizado',_utf8mb4'anulado')))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `estudio`
--

LOCK TABLES `estudio` WRITE;
/*!40000 ALTER TABLE `estudio` DISABLE KEYS */;
INSERT INTO `estudio` VALUES (2,5,1,1,'hemograma',NULL,'solicitado','2026-12-10 18:37:31',NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `estudio` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `evaluacion_enfermeria`
--

DROP TABLE IF EXISTS `evaluacion_enfermeria`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `evaluacion_enfermeria` (
  `id_evaluacion_enfermeria` int NOT NULL AUTO_INCREMENT,
  `id_enfermero` int NOT NULL,
  `id_internacion` int NOT NULL,
  `id_cuidado_paciente` int NOT NULL,
  `sintomas` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `presion_arterial` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `frecuencia_cardiaca` int DEFAULT NULL,
  `frecuencia_respiratoria` int DEFAULT NULL,
  `temperatura` float DEFAULT NULL,
  `plan_cuidados` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `observaciones` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `fecha_evaluacion` datetime NOT NULL,
  `estado` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'activa',
  `motivo_anulacion` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fecha_anulacion` datetime DEFAULT NULL,
  `fecha_actualizacion` datetime DEFAULT NULL,
  `id_usuario_edicion` int DEFAULT NULL,
  `id_usuario_anulacion` int DEFAULT NULL,
  PRIMARY KEY (`id_evaluacion_enfermeria`),
  KEY `evaluacion_enfermeria_ibfk_3` (`id_cuidado_paciente`),
  KEY `evaluacion_enfermeria_ibfk_2` (`id_internacion`),
  KEY `evaluacion_enfermeria_ibfk_1` (`id_enfermero`),
  CONSTRAINT `evaluacion_enfermeria_ibfk_1` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`) ON DELETE RESTRICT,
  CONSTRAINT `evaluacion_enfermeria_ibfk_2` FOREIGN KEY (`id_internacion`) REFERENCES `internacion` (`id_internacion`) ON DELETE RESTRICT,
  CONSTRAINT `evaluacion_enfermeria_ibfk_3` FOREIGN KEY (`id_cuidado_paciente`) REFERENCES `cuidado_paciente` (`id_cuidado_paciente`) ON DELETE RESTRICT,
  CONSTRAINT `chk_evaluacion_estado` CHECK ((`estado` in (_utf8mb4'activa',_utf8mb4'anulada'))),
  CONSTRAINT `chk_evaluacion_fc` CHECK (((`frecuencia_cardiaca` is null) or (`frecuencia_cardiaca` >= 0))),
  CONSTRAINT `chk_evaluacion_fr` CHECK (((`frecuencia_respiratoria` is null) or (`frecuencia_respiratoria` >= 0))),
  CONSTRAINT `chk_evaluacion_temp` CHECK (((`temperatura` is null) or ((`temperatura` > 0) and (`temperatura` <= 50))))
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `evaluacion_enfermeria`
--

LOCK TABLES `evaluacion_enfermeria` WRITE;
/*!40000 ALTER TABLE `evaluacion_enfermeria` DISABLE KEYS */;
INSERT INTO `evaluacion_enfermeria` VALUES (2,1,2,1,'fiebre y malestar ','120/80',80,80,37,'....','Evaluación registrada.','2026-12-03 03:32:59','activa',NULL,NULL,NULL,NULL,NULL),(7,1,5,1,'wasdasd','120/80',80,80,38,'.....','Evaluación registrada.','2026-12-06 20:32:15','activa',NULL,NULL,NULL,NULL,NULL),(11,1,12,1,'paciente inconsiente, herida en el brazo derecho','120/80',80,80,37,'....','respuesta a estimulos','2026-12-10 21:07:50','activa',NULL,NULL,NULL,NULL,NULL),(12,1,13,1,'dolor de cabeza y fiebre','120/80',80,80,38.5,'----','estable, paciente conciente..','2026-12-11 00:32:04','activa',NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `evaluacion_enfermeria` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `habitacion`
--

DROP TABLE IF EXISTS `habitacion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `habitacion` (
  `id_habitacion` int NOT NULL AUTO_INCREMENT,
  `id_ala` int NOT NULL,
  `nro_habitacion` int NOT NULL,
  `estado` tinyint(1) NOT NULL,
  PRIMARY KEY (`id_habitacion`),
  UNIQUE KEY `uq_habitacion_ala_nro` (`id_ala`,`nro_habitacion`),
  CONSTRAINT `habitacion_ibfk_1` FOREIGN KEY (`id_ala`) REFERENCES `ala` (`id_ala`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `habitacion`
--

LOCK TABLES `habitacion` WRITE;
/*!40000 ALTER TABLE `habitacion` DISABLE KEYS */;
INSERT INTO `habitacion` VALUES (1,1,101,1),(2,1,102,1),(3,1,103,1),(4,1,104,1),(5,1,105,1),(6,1,106,1),(7,1,107,1),(8,1,108,1),(9,1,109,1),(10,1,110,1),(11,2,201,1),(12,2,202,1),(13,2,203,1),(14,2,204,1),(15,2,205,1),(16,2,206,1),(17,2,207,1),(18,2,208,1),(19,2,209,1),(20,2,210,1),(21,3,301,1),(22,3,302,1),(23,3,303,1),(24,3,304,1),(25,3,305,1),(26,3,306,1),(27,3,307,1),(28,3,308,1),(29,3,309,1),(30,3,310,1),(31,4,401,1),(32,4,402,1),(33,4,403,1),(34,4,404,1),(35,4,405,1),(36,4,406,1),(37,4,407,1),(38,4,408,1),(39,4,409,1),(40,4,410,1);
/*!40000 ALTER TABLE `habitacion` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `indicacion_enfermeria`
--

DROP TABLE IF EXISTS `indicacion_enfermeria`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `indicacion_enfermeria` (
  `id_indicacion` int NOT NULL AUTO_INCREMENT,
  `id_parte_medico` int NOT NULL,
  `descripcion` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pendiente',
  `fecha_indicacion` datetime NOT NULL,
  `fecha_realizacion` datetime DEFAULT NULL,
  `id_enfermero` int DEFAULT NULL,
  `motivo_anulacion` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fecha_anulacion` datetime DEFAULT NULL,
  `id_usuario_anulacion` int DEFAULT NULL,
  `fecha_deshacer` datetime DEFAULT NULL,
  `id_usuario_deshacer` int DEFAULT NULL,
  PRIMARY KEY (`id_indicacion`),
  KEY `id_enfermero` (`id_enfermero`),
  KEY `indicacion_enfermeria_ibfk_2` (`id_parte_medico`),
  CONSTRAINT `indicacion_enfermeria_ibfk_2` FOREIGN KEY (`id_parte_medico`) REFERENCES `parte_medico` (`id_parte_medico`) ON DELETE RESTRICT,
  CONSTRAINT `indicacion_enfermeria_ibfk_3` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`) ON DELETE SET NULL,
  CONSTRAINT `chk_indicacion_estado` CHECK ((`estado` in (_utf8mb4'pendiente',_utf8mb4'realizada',_utf8mb4'anulada')))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `indicacion_enfermeria`
--

LOCK TABLES `indicacion_enfermeria` WRITE;
/*!40000 ALTER TABLE `indicacion_enfermeria` DISABLE KEYS */;
INSERT INTO `indicacion_enfermeria` VALUES (1,2,'ibuprofeno cada 8hs','realizada','2026-12-03 18:40:33','2026-12-06 19:49:07',1,NULL,NULL,NULL,NULL,NULL),(4,6,'ibuprofeno cada 8hs','realizada','2026-12-06 19:48:30','2026-12-06 19:49:03',1,NULL,NULL,NULL,NULL,NULL),(5,7,'poner paños de agua fria para bajar la temperatura y darle ibuprofeno.','pendiente','2026-12-10 18:36:51',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(6,8,'reposo por 24hs y ibuprofeno cada 8hs','realizada','2026-12-11 00:34:28','2026-12-11 00:36:24',1,NULL,NULL,NULL,NULL,NULL),(7,9,'reposo durante 24 hs, dar ibuprofeno cada 8hs y controlar herida','realizada','2026-12-11 17:00:26','2026-12-11 17:00:55',1,NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `indicacion_enfermeria` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `internacion`
--

DROP TABLE IF EXISTS `internacion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `internacion` (
  `id_internacion` int NOT NULL AUTO_INCREMENT,
  `id_admision` int NOT NULL,
  `id_motivo_internacion` int NOT NULL,
  `fecha_ingreso` datetime NOT NULL,
  `fecha_salida` datetime DEFAULT NULL,
  `estado` tinyint(1) NOT NULL,
  `indicaciones_alta` text COLLATE utf8mb4_unicode_ci,
  `receta_alta` text COLLATE utf8mb4_unicode_ci,
  `seguimiento_alta` text COLLATE utf8mb4_unicode_ci,
  `motivo_cancelacion` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id_internacion`),
  KEY `internacion_ibfk_3` (`id_motivo_internacion`),
  KEY `internacion_ibfk_2` (`id_admision`),
  CONSTRAINT `internacion_ibfk_2` FOREIGN KEY (`id_admision`) REFERENCES `admision` (`id_admision`) ON DELETE RESTRICT,
  CONSTRAINT `internacion_ibfk_3` FOREIGN KEY (`id_motivo_internacion`) REFERENCES `motivo_internacion` (`id_motivo_internacion`) ON DELETE RESTRICT,
  CONSTRAINT `chk_internacion_fechas` CHECK (((`fecha_salida` is null) or (`fecha_salida` >= `fecha_ingreso`)))
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `internacion`
--

LOCK TABLES `internacion` WRITE;
/*!40000 ALTER TABLE `internacion` DISABLE KEYS */;
INSERT INTO `internacion` VALUES (2,2,9,'2026-12-03 00:00:00','2026-12-10 13:27:23',0,'reposo durante 1 semana, controlar la herida cada 4hs','ibuprofeno durante la semana de reposo, 1 comprimido cada 8hs','volver dentro de 2 semanas, si nota alguna molestia consultar de inmediato',NULL),(5,8,9,'2026-12-06 00:00:00','2026-12-10 21:02:45',0,'reposo durante 15 dias..','si siente dolor o molestias tomar ibuprofeno','volver dentro de una semana..',NULL),(12,16,9,'2026-12-10 00:00:00',NULL,1,NULL,NULL,NULL,NULL),(13,17,9,'2026-12-10 00:00:00',NULL,1,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `internacion` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medicamento`
--

DROP TABLE IF EXISTS `medicamento`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medicamento` (
  `id_medicamento` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_medicamento`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medicamento`
--

LOCK TABLES `medicamento` WRITE;
/*!40000 ALTER TABLE `medicamento` DISABLE KEYS */;
/*!40000 ALTER TABLE `medicamento` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medicamento_paciente`
--

DROP TABLE IF EXISTS `medicamento_paciente`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medicamento_paciente` (
  `id_medicamento_paciente` int NOT NULL AUTO_INCREMENT,
  `id_paciente` int NOT NULL,
  `dosis` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `frecuencia` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fecha_inicio` datetime DEFAULT NULL,
  `fecha_fin` datetime DEFAULT NULL,
  `id_enfermero` int DEFAULT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  `fecha_registro` datetime NOT NULL,
  `id_medicamento` int NOT NULL,
  PRIMARY KEY (`id_medicamento_paciente`),
  KEY `id_enfermero` (`id_enfermero`),
  KEY `medicamento_paciente_ibfk_1` (`id_paciente`),
  KEY `fk_medicamento_paciente_id_medicamento` (`id_medicamento`),
  CONSTRAINT `fk_medicamento_paciente_id_medicamento` FOREIGN KEY (`id_medicamento`) REFERENCES `medicamento` (`id_medicamento`) ON DELETE RESTRICT,
  CONSTRAINT `medicamento_paciente_ibfk_1` FOREIGN KEY (`id_paciente`) REFERENCES `paciente` (`id_paciente`) ON DELETE RESTRICT,
  CONSTRAINT `medicamento_paciente_ibfk_2` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medicamento_paciente`
--

LOCK TABLES `medicamento_paciente` WRITE;
/*!40000 ALTER TABLE `medicamento_paciente` DISABLE KEYS */;
/*!40000 ALTER TABLE `medicamento_paciente` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medico`
--

DROP TABLE IF EXISTS `medico`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medico` (
  `id_medico` int NOT NULL AUTO_INCREMENT,
  `id_especializacion` int NOT NULL,
  `nro_matricula` int NOT NULL,
  `nombre` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `apellido` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `documento` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `celular` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_medico`),
  UNIQUE KEY `nro_matricula` (`nro_matricula`),
  UNIQUE KEY `uq_medico_documento` (`documento`),
  KEY `medico_ibfk_1` (`id_especializacion`),
  CONSTRAINT `medico_ibfk_1` FOREIGN KEY (`id_especializacion`) REFERENCES `especializacion` (`id_especializacion`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medico`
--

LOCK TABLES `medico` WRITE;
/*!40000 ALTER TABLE `medico` DISABLE KEYS */;
INSERT INTO `medico` VALUES (1,1,1001,'Juan','Pérez','20111222','3815551234',1);
/*!40000 ALTER TABLE `medico` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `motivo_internacion`
--

DROP TABLE IF EXISTS `motivo_internacion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `motivo_internacion` (
  `id_motivo_internacion` int NOT NULL AUTO_INCREMENT,
  `nombre_motivo` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_motivo_internacion`),
  UNIQUE KEY `uq_motivo_nombre` (`nombre_motivo`)
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `motivo_internacion`
--

LOCK TABLES `motivo_internacion` WRITE;
/*!40000 ALTER TABLE `motivo_internacion` DISABLE KEYS */;
INSERT INTO `motivo_internacion` VALUES (6,'Accidente cerebrovascular'),(4,'Apendicitis'),(10,'Asma severa'),(1,'Cirugía'),(11,'Cirugía programada'),(9,'COVID-19'),(19,'Deshidratación severa'),(8,'Diabetes descompensada'),(15,'Embolia pulmonar'),(5,'Fractura de fémur'),(12,'Hemorragia digestiva'),(17,'Hipertensión descompensada'),(3,'Infarto agudo de miocardio'),(13,'Infección urinaria'),(7,'Insuficiencia renal'),(2,'Neumonía'),(14,'Pancreatitis'),(18,'Reacción alérgica grave'),(16,'Traumatismo craneoencefálico');
/*!40000 ALTER TABLE `motivo_internacion` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `obra_social`
--

DROP TABLE IF EXISTS `obra_social`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `obra_social` (
  `id_obra_social` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_obra_social`),
  UNIQUE KEY `uq_obra_social_nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `obra_social`
--

LOCK TABLES `obra_social` WRITE;
/*!40000 ALTER TABLE `obra_social` DISABLE KEYS */;
INSERT INTO `obra_social` VALUES (1,'DOSEP'),(4,'DOSPU'),(5,'MEDIFE'),(2,'OSDE'),(3,'PAMI');
/*!40000 ALTER TABLE `obra_social` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `paciente`
--

DROP TABLE IF EXISTS `paciente`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `paciente` (
  `id_paciente` int NOT NULL AUTO_INCREMENT,
  `id_obra_social` int DEFAULT NULL,
  `nombre` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `apellido` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sexo` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `dni` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `peso` float DEFAULT NULL,
  `altura` float DEFAULT NULL,
  `fecha_nacimiento` date NOT NULL,
  `direccion` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `telefono` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  `pacientenn` tinyint(1) NOT NULL DEFAULT '0',
  `alergias_verificadas` tinyint(1) NOT NULL DEFAULT '0',
  `fecha_verificacion_alergias` datetime DEFAULT NULL,
  `antecedentes_verificados` tinyint(1) NOT NULL DEFAULT '0',
  `fecha_verificacion_antecedentes` datetime DEFAULT NULL,
  PRIMARY KEY (`id_paciente`),
  UNIQUE KEY `dni` (`dni`),
  KEY `paciente_ibfk_1` (`id_obra_social`),
  CONSTRAINT `paciente_ibfk_1` FOREIGN KEY (`id_obra_social`) REFERENCES `obra_social` (`id_obra_social`) ON DELETE SET NULL,
  CONSTRAINT `chk_paciente_altura` CHECK (((`altura` is null) or (`altura` > 0))),
  CONSTRAINT `chk_paciente_nn_dni` CHECK ((((`pacientenn` = 1) and (`dni` like _utf8mb4'NN-%')) or ((`pacientenn` = 0) and (not((`dni` like _utf8mb4'NN-%')))))),
  CONSTRAINT `chk_paciente_peso` CHECK (((`peso` is null) or (`peso` > 0)))
) ENGINE=InnoDB AUTO_INCREMENT=27 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `paciente`
--

LOCK TABLES `paciente` WRITE;
/*!40000 ALTER TABLE `paciente` DISABLE KEYS */;
INSERT INTO `paciente` VALUES (1,1,'Sofía','Martínez','Femenino','11223344',60,165,'1992-08-15','Av. Illia 500','1144556677',1,0,0,NULL,0,NULL),(2,2,'Lucas','Fernández','Masculino','22334455',75,178,'1988-03-10','Calle España 245','1133221100',1,0,0,NULL,0,NULL),(3,3,'Valentina','López','Femenino','33445566',65,170,'1995-12-20','B° Jardín 123','1177889900',1,0,0,NULL,0,NULL),(4,4,'Martín','González','Masculino','44556677',85,180,'1975-07-04','Calle Mitre 456','1155667788',1,0,0,NULL,0,NULL),(5,5,'Camila','Rojas','Femenino','55667788',55,160,'2000-01-30','Av. Perón 789','1166778899',1,0,0,NULL,0,NULL),(6,NULL,'Ignacio','Pérez','Masculino','66778899',70,175,'1999-09-09','Mi casa','1199887766',1,0,1,'2026-12-11 16:57:50',1,'2026-12-10 21:07:50'),(16,NULL,'Agustin','Benenatti','Masculino','42220800',73,1.8,'1999-11-09','mod 2 mza 51 c 7','2665111283',1,0,1,'2026-12-11 00:00:03',1,'2026-12-11 00:32:04');
/*!40000 ALTER TABLE `paciente` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `paciente_alergia`
--

DROP TABLE IF EXISTS `paciente_alergia`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `paciente_alergia` (
  `id_paciente_alergia` int NOT NULL AUTO_INCREMENT,
  `id_paciente` int NOT NULL,
  `id_alergia` int NOT NULL,
  `gravedad` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `observaciones` text COLLATE utf8mb4_unicode_ci,
  `fecha_registro` datetime NOT NULL,
  `id_enfermero` int DEFAULT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_paciente_alergia`),
  UNIQUE KEY `paciente_alergia_id_paciente_id_alergia` (`id_paciente`,`id_alergia`),
  KEY `id_enfermero` (`id_enfermero`),
  KEY `paciente_alergia_ibfk_2` (`id_alergia`),
  CONSTRAINT `paciente_alergia_ibfk_1` FOREIGN KEY (`id_paciente`) REFERENCES `paciente` (`id_paciente`) ON DELETE RESTRICT,
  CONSTRAINT `paciente_alergia_ibfk_2` FOREIGN KEY (`id_alergia`) REFERENCES `alergia` (`id_alergia`) ON DELETE RESTRICT,
  CONSTRAINT `paciente_alergia_ibfk_3` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `paciente_alergia`
--

LOCK TABLES `paciente_alergia` WRITE;
/*!40000 ALTER TABLE `paciente_alergia` DISABLE KEYS */;
INSERT INTO `paciente_alergia` VALUES (3,16,1,NULL,NULL,'2026-12-11 00:00:03',NULL,1),(4,6,9,'Leve',NULL,'2026-12-11 16:57:49',1,1);
/*!40000 ALTER TABLE `paciente_alergia` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `parentesco`
--

DROP TABLE IF EXISTS `parentesco`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `parentesco` (
  `id_parentesco` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_parentesco`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `parentesco`
--

LOCK TABLES `parentesco` WRITE;
/*!40000 ALTER TABLE `parentesco` DISABLE KEYS */;
INSERT INTO `parentesco` VALUES (1,'Madre');
/*!40000 ALTER TABLE `parentesco` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `parte_medico`
--

DROP TABLE IF EXISTS `parte_medico`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `parte_medico` (
  `id_parte_medico` int NOT NULL AUTO_INCREMENT,
  `id_internacion` int NOT NULL,
  `id_medico` int NOT NULL,
  `id_diagnostico` int NOT NULL,
  `id_tratamiento` int NOT NULL,
  `fecha` datetime NOT NULL,
  `estado` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'activa',
  `motivo_anulacion` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fecha_anulacion` datetime DEFAULT NULL,
  `id_usuario_anulacion` int DEFAULT NULL,
  PRIMARY KEY (`id_parte_medico`),
  KEY `parte_medico_ibfk_2` (`id_medico`),
  KEY `parte_medico_ibfk_3` (`id_diagnostico`),
  KEY `parte_medico_ibfk_4` (`id_tratamiento`),
  KEY `parte_medico_ibfk_1` (`id_internacion`),
  CONSTRAINT `parte_medico_ibfk_1` FOREIGN KEY (`id_internacion`) REFERENCES `internacion` (`id_internacion`) ON DELETE RESTRICT,
  CONSTRAINT `parte_medico_ibfk_2` FOREIGN KEY (`id_medico`) REFERENCES `medico` (`id_medico`) ON DELETE RESTRICT,
  CONSTRAINT `parte_medico_ibfk_3` FOREIGN KEY (`id_diagnostico`) REFERENCES `diagnostico` (`id_diagnostico`) ON DELETE RESTRICT,
  CONSTRAINT `parte_medico_ibfk_4` FOREIGN KEY (`id_tratamiento`) REFERENCES `tratamiento` (`id_tratamiento`) ON DELETE RESTRICT,
  CONSTRAINT `chk_parte_estado` CHECK ((`estado` in (_utf8mb4'activa',_utf8mb4'anulada')))
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `parte_medico`
--

LOCK TABLES `parte_medico` WRITE;
/*!40000 ALTER TABLE `parte_medico` DISABLE KEYS */;
INSERT INTO `parte_medico` VALUES (2,2,1,2,2,'2026-12-03 18:40:33','activa',NULL,NULL,NULL),(6,2,1,6,2,'2026-12-06 19:48:30','activa',NULL,NULL,NULL),(7,5,1,7,6,'2026-12-10 18:36:51','activa',NULL,NULL,NULL),(8,13,1,8,7,'2026-12-11 00:34:28','activa',NULL,NULL,NULL),(9,12,1,9,8,'2026-12-11 17:00:26','activa',NULL,NULL,NULL);
/*!40000 ALTER TABLE `parte_medico` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `recepcionista`
--

DROP TABLE IF EXISTS `recepcionista`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `recepcionista` (
  `id_recepcionista` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `apellido` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `documento` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `celular` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_recepcionista`),
  UNIQUE KEY `dni` (`documento`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `recepcionista`
--

LOCK TABLES `recepcionista` WRITE;
/*!40000 ALTER TABLE `recepcionista` DISABLE KEYS */;
INSERT INTO `recepcionista` VALUES (1,'Ana','Rodríguez','30111222','3815553456',1);
/*!40000 ALTER TABLE `recepcionista` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tipo_admision`
--

DROP TABLE IF EXISTS `tipo_admision`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tipo_admision` (
  `id_tipo_admision` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_tipo_admision`),
  UNIQUE KEY `uq_tipo_admision_nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tipo_admision`
--

LOCK TABLES `tipo_admision` WRITE;
/*!40000 ALTER TABLE `tipo_admision` DISABLE KEYS */;
INSERT INTO `tipo_admision` VALUES (3,'Consulta programada'),(4,'Derivacion'),(1,'Emergencia'),(2,'Urgencia');
/*!40000 ALTER TABLE `tipo_admision` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tipo_estudio`
--

DROP TABLE IF EXISTS `tipo_estudio`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tipo_estudio` (
  `id_tipo_estudio` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_tipo_estudio`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tipo_estudio`
--

LOCK TABLES `tipo_estudio` WRITE;
/*!40000 ALTER TABLE `tipo_estudio` DISABLE KEYS */;
INSERT INTO `tipo_estudio` VALUES (1,'Laboratorio',1),(2,'Radiografía',1),(3,'Resonancia magnética',1),(4,'Tomografía',1),(5,'Ecografía',1);
/*!40000 ALTER TABLE `tipo_estudio` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tratamiento`
--

DROP TABLE IF EXISTS `tratamiento`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tratamiento` (
  `id_tratamiento` int NOT NULL AUTO_INCREMENT,
  `descripcion` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id_tratamiento`),
  UNIQUE KEY `uq_tratamiento_descripcion` (`descripcion`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tratamiento`
--

LOCK TABLES `tratamiento` WRITE;
/*!40000 ALTER TABLE `tratamiento` DISABLE KEYS */;
INSERT INTO `tratamiento` VALUES (2,'ibuprofeno cada 8hs'),(6,'poner paños de agua fria para bajar la temperatura y darle ibuprofeno.'),(8,'reposo durante 24 hs, dar ibuprofeno cada 8hs y controlar herida'),(7,'reposo por 24hs y ibuprofeno cada 8hs');
/*!40000 ALTER TABLE `tratamiento` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuario`
--

DROP TABLE IF EXISTS `usuario`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuario` (
  `id_usuario` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `debe_cambiar_password` tinyint(1) NOT NULL DEFAULT '0',
  `id_medico` int DEFAULT NULL,
  `id_enfermero` int DEFAULT NULL,
  `id_recepcionista` int DEFAULT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  `session_version` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `email` (`email`),
  KEY `usuario_ibfk_1` (`id_medico`),
  KEY `usuario_ibfk_2` (`id_enfermero`),
  KEY `usuario_ibfk_3` (`id_recepcionista`),
  CONSTRAINT `usuario_ibfk_1` FOREIGN KEY (`id_medico`) REFERENCES `medico` (`id_medico`),
  CONSTRAINT `usuario_ibfk_2` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`),
  CONSTRAINT `usuario_ibfk_3` FOREIGN KEY (`id_recepcionista`) REFERENCES `recepcionista` (`id_recepcionista`),
  CONSTRAINT `chk_usuario_vinculo` CHECK (((((`id_medico` is not null) + (`id_enfermero` is not null)) + (`id_recepcionista` is not null)) <= 1))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuario`
--

LOCK TABLES `usuario` WRITE;
/*!40000 ALTER TABLE `usuario` DISABLE KEYS */;
INSERT INTO `usuario` VALUES (1,'admin@admin.com','$2b$10$upnuibtjb4RrAxe2IgeRDOv6XVBbz1uwYRozbif.ZUDGB83U5QyZW',0,NULL,NULL,NULL,1,0),(2,'medico@medico.com','$2b$10$H2wbnED2Yoync3DWpOFvuOBtg.LnycA30QlXlPxlUj.1p8m7v.79a',0,1,NULL,NULL,1,3),(3,'enfermero@enfermero.com','$2b$10$DipWaD.5gY1kv5bvFok.POJtREP0qigm6/TZRDiRxJ7t7mL4T8DvW',0,NULL,1,NULL,1,4),(4,'recep@recep.com','$2b$10$t8np0iBdBq4wxaT3Mgrng.HeB7jxIdQ9TuMiWH4APsbYsBWXOeWbm',0,NULL,NULL,1,1,2);
/*!40000 ALTER TABLE `usuario` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'hospital'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-12 18:13:52
